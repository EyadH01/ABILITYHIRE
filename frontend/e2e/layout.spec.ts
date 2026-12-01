import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PATHS = ["/", "/jobs", "/jobs/123", "/map?city=Irbid", "/assistant", "/account", "/nowhere"];
const MINIMUM_TARGET = 48;

async function open(page: Page, path: string, settings: Record<string, string> = {}) {
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { user: null, can_restore: false } }));
  await page.addInitScript((values) => {
    for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
  }, settings);
  await page.goto(path);
  await expect(page.locator("h1")).toHaveCount(1);
}

for (const language of ["en", "ar"]) {
  for (const mode of ["light", "dark", "calm"]) {
    for (const contrast of ["normal", "more"]) {
      test(`no accessibility violations: ${language}, ${mode}, ${contrast} contrast`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        for (const path of PATHS) {
          await open(page, path, {
            abilityHireLang: language,
            abilityHireMode: mode,
            abilityHireContrast: contrast,
          });
          const { violations } = await new AxeBuilder({ page }).analyze();
          expect(violations.map(({ id, nodes }) => `${path} ${id} ${nodes[0]?.html}`)).toEqual([]);
        }
      });
    }
  }
}

test("nothing is wider than the screen, even with the largest text", async ({ page, isMobile }) => {
  if (!isMobile) await page.setViewportSize({ width: 320, height: 640 });
  for (const language of ["en", "ar"]) {
    for (const path of PATHS) {
      await open(page, path, { abilityHireLang: language, abilityHireTextSize: "5" });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${language} ${path}`).toBeLessThanOrEqual(0);
    }
  }
});

test("works at 400% zoom", async ({ page, isMobile }) => {
  test.skip(isMobile, "zoom is tested with a narrow desktop window");
  await page.setViewportSize({ width: 320, height: 256 });
  await open(page, "/");
  const obscured = await page.evaluate(() => {
    const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
    const tabs = document.querySelector("nav.fixed")?.getBoundingClientRect().height ?? 0;
    return (header + tabs) / window.innerHeight;
  });
  expect(obscured).toBeLessThan(0.6);
});

test("phones get bottom tabs and wide screens get header links", async ({ page, isMobile }) => {
  await open(page, "/");
  await expect(page.locator("header nav")).toBeVisible({ visible: !isMobile });
  await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(1);
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link")).toHaveCount(5);
});

test("targets are large enough on phones", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phones only");
  await open(page, "/");
  const small = await page.locator("a:visible, button:visible").evaluateAll(
    (elements, minimum) =>
      elements
        .filter((element) => !element.matches('[href="#main"]'))
        .map((element) => ({ text: element.textContent, box: element.getBoundingClientRect() }))
        .filter(({ box }) => box.height < minimum - 0.5 || box.width < minimum - 0.5)
        .map(({ text, box }) => `${text} ${box.width}x${box.height}`),
    MINIMUM_TARGET,
  );
  expect(small).toEqual([]);
});

test("the page can be used with the keyboard only", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop only");
  await open(page, "/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await page.getByRole("link", { name: "Find jobs", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Find a job" })).toBeFocused();
  await expect(page).toHaveTitle("Find jobs - AbilityHire");
});

test("focus is never hidden behind the header or the tabs", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "WebKit does not move through links with Tab");
  await open(page, "/");
  const count = await page.locator("main a").count();
  for (let index = 0; index < count; index += 1) {
    const link = page.locator("main a").nth(index);
    await link.focus();
    const isOnTop = await link.evaluate((element) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      const front = document.elementFromPoint(left + width / 2, top + height / 2);
      return element === front || element.contains(front);
    });
    expect(isOnTop).toBe(true);
  }
});

test("settings apply before the page is drawn and survive a reload", async ({ page }) => {
  await open(page, "/");
  await page.getByRole("button", { name: "Accessibility settings" }).click();
  const panel = page.getByRole("dialog", { name: "Accessibility settings" });
  await panel.getByRole("button", { name: "العربية" }).click();
  await page.getByRole("switch", { name: "تباين عالٍ" }).check();
  await page.keyboard.press("Escape");
  await page.reload({ waitUntil: "commit" });
  const root = page.locator("html");
  await expect(root).toHaveAttribute("dir", "rtl");
  await expect(root).toHaveAttribute("data-contrast", "more");
});

test("open panels have no accessibility violations", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/");
  const openers = isMobile ? ["Accessibility settings", "Open menu"] : ["Accessibility settings"];
  for (const opener of openers) {
    await page.getByRole("button", { name: opener }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: opener })).toBeFocused();
  }
});

test("reduced motion turns transitions off", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/");
  const duration = await page
    .getByRole("link", { name: "Find a job" })
    .evaluate((element) => parseFloat(getComputedStyle(element).transitionDuration));
  expect(duration).toBeLessThan(0.001);
});

test("the calm colors have no movement and more space between lines", async ({ page }) => {
  const lineHeight = () =>
    page
      .locator("main p")
      .first()
      .evaluate((element) => parseFloat(getComputedStyle(element).lineHeight));
  const transition = () =>
    page
      .getByRole("link", { name: "Find a job" })
      .evaluate((element) => getComputedStyle(element).transitionProperty);
  await open(page, "/", { abilityHireLang: "en", abilityHireMode: "light" });
  const usual = await lineHeight();
  expect(await transition()).not.toBe("none");
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "calm"));
  expect(await lineHeight()).toBeGreaterThan(usual);
  expect(await transition()).toBe("none");
});

test("the app shell opens offline", async ({ page, context, browserName }) => {
  test.skip(browserName === "webkit", "Playwright does not run service workers in WebKit");
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.goto("/jobs");
  await expect(page.getByRole("heading", { level: 1, name: "Find a job" })).toBeVisible();
  await expect(page.getByText("You are offline.")).toBeVisible();
});
