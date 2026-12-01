import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const USER = { id: 1, role: "seeker", first_name: "Sara" };

async function prepare(page: Page, language = "en") {
  await page.route("**/api/messages", (route) => route.fulfill({ json: { messages: [] } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { user: null, can_restore: false } }));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((value) => localStorage.setItem("abilityHireLang", value), language);
}

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).exclude("[data-live-announcer]").analyze();
  expect(violations.map(({ id, nodes }) => `${id} ${nodes[0]?.html}`)).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

for (const [language, title, submit] of [
  ["en", "Sign in", "Sign in"],
  ["ar", "تسجيل الدخول", "تسجيل الدخول"],
] as const) {
  test(`sign in: empty, with problems and after a wrong password (${language})`, async ({ page }) => {
    await prepare(page, language);
    await page.route("**/api/auth/login", (route) =>
      route.fulfill({ status: 401, json: { error: { code: "invalid_credentials", message: "" } } }),
    );
    await page.goto("/login");
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expectAccessible(page);
    await page.locator("main").getByRole("button", { name: submit, exact: true }).click();
    await expect(page.getByRole("alert").filter({ has: page.locator("li") })).toBeFocused();
    await expectAccessible(page);
    await page.locator("#email").fill("sara@example.com");
    await page.locator("#password").fill("wrong");
    await page.locator("#password").press("Enter");
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toHaveCount(1);
    await expectAccessible(page);
  });

  test(`sign up and contact details (${language})`, async ({ page }) => {
    await prepare(page, language);
    await page.route("**/api/auth/signup", (route) =>
      route.fulfill({ status: 201, json: { signup_token: "token", role: "seeker" } }),
    );
    await page.goto("/signup");
    await expectAccessible(page);
    await page.getByRole("radio").first().check();
    await page.locator("#firstName").fill("Sara");
    await page.locator("#lastName").fill("Example");
    await page.locator("#email").fill("sara@example.com");
    await page.locator("#password").fill("Str0ng!Pass");
    await page.locator("#repeatPassword").fill("Str0ng!Pass");
    await page.locator("#repeatPassword").press("Enter");
    await expect(page).toHaveURL(/\/seekerinfo$/);
    await expect(page.locator("h1")).toBeFocused();
    await expectAccessible(page);
    await page.route("**/api/auth/signup/details", (route) =>
      route.fulfill({
        status: 422,
        json: {
          error: {
            code: "invalid_fields",
            message: "",
            fields: { document: "required", gender: "required" },
          },
        },
      }),
    );
    await page.locator("form button[type=submit]").click();
    await page.locator("a[href='#document']").click();
    await expect(page.locator("#document")).toBeFocused();
    await expectAccessible(page);
  });

  test(`password reset (${language})`, async ({ page }) => {
    await prepare(page, language);
    await page.route("**/api/auth/password-reset", (route) =>
      route.fulfill({ status: 201, json: { reset_token: "token" } }),
    );
    await page.route("**/api/auth/password-reset/verify", (route) =>
      route.fulfill({ json: { verified: true } }),
    );
    await page.route("**/api/auth/password-reset/confirm", (route) =>
      route.fulfill({ json: { reset: true } }),
    );
    await page.goto("/forgot-password");
    await expectAccessible(page);
    await page.locator("#identifier").fill("sara@example.com");
    await page.locator("#identifier").press("Enter");
    await expect(page.locator("#code")).toHaveAttribute("autocomplete", "one-time-code");
    await expectAccessible(page);
    await page.locator("#code").fill("123456");
    await page.locator("#code").press("Enter");
    await expect(page).toHaveURL(/\/reset-password-otp$/);
    await expectAccessible(page);
    await page.locator("#password").fill("N3w!Password");
    await page.locator("#repeatPassword").fill("N3w!Password");
    await page.locator("#repeatPassword").press("Enter");
    await expect(page).toHaveURL(/\/login$/);
    await expectAccessible(page);
  });
}

test("sign up with the keyboard only", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop only");
  await prepare(page);
  await page.route("**/api/auth/signup", (route) =>
    route.fulfill({ status: 201, json: { signup_token: "token", role: "publisher" } }),
  );
  await page.goto("/signup");
  const focused = () =>
    page.evaluate(() => document.activeElement?.id || document.activeElement?.getAttribute("value"));
  const tabTo = async (id: string) => {
    for (let presses = 0; presses < 40; presses += 1) {
      if ((await focused()) === id) return;
      await page.keyboard.press("Tab");
    }
    throw new Error(`${id} cannot be reached with Tab`);
  };
  await tabTo("seeker");
  await page.keyboard.press("ArrowDown");
  for (const [id, text] of [
    ["firstName", "Lina"],
    ["lastName", "Example"],
    ["email", "lina@example.com"],
    ["password", "Str0ng!Pass"],
    ["repeatPassword", "Str0ng!Pass"],
  ] as const) {
    await tabTo(id);
    await page.keyboard.type(text);
  }
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/publisherinfo$/);
  await expect(page.locator("h1")).toBeFocused();
});

test("sign in returns to the page people came from", async ({ page }) => {
  await prepare(page);
  await page.route("**/api/auth/login", (route) => route.fulfill({ json: { user: USER } }));
  await page.route("**/notifications/count", (route) => route.fulfill({ json: { unread_count: 0 } }));
  await page.goto("/login?next=%2Fjobs%2F5");
  await page.locator("#email").fill("sara@example.com");
  await page.locator("#password").fill("Secret1!");
  await page.locator("#password").press("Enter");
  await expect(page).toHaveURL(/\/jobs\/5$/);
  await page.goBack();
  await expect(page).not.toHaveURL(/\/login/);
});
