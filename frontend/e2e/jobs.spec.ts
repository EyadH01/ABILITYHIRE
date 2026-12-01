import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const job = (id: number) => ({
  id,
  title: id % 2 ? `Accessibility tester ${id}` : `مطوّر واجهات ${id}`,
  description: "",
  city: "Amman",
  salary: 900,
  currency: "JOD",
  posted_on: "2026-11-20",
  status: "Open",
  disability_type: "Hearing impairment",
  job_type: "remote",
  accommodations: ["screen_reader_friendly_tools", "flexible_hours", "assistive_technology_provided"],
  is_saved: false,
  has_applied: id === 2,
});

async function prepare(page: Page, language = "en", mode = "light") {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    ([lang, theme]) => {
      localStorage.setItem("abilityHireLang", lang ?? "en");
      localStorage.setItem("abilityHireMode", theme ?? "light");
    },
    [language, mode],
  );
  await page.route("**/api/messages", (route) => route.fulfill({ json: { messages: [] } }));
  await page.route("**/notifications/count", (route) => route.fulfill({ json: { unread_count: 3 } }));
  await page.route("**/api/auth/me", (route) =>
    route.fulfill({ json: { user: { id: 1, role: "seeker", first_name: "Sara" }, can_restore: false } }),
  );
  await page.route("**/api/jobs/filters", (route) =>
    route.fulfill({ json: { disability_types: ["Deafness"] } }),
  );
  await page.route("**/api/jobs/featured", (route) =>
    route.fulfill({ json: { jobs: [job(1), job(2), job(3)] } }),
  );
  await page.route("**/api/map/cities", (route) =>
    route.fulfill({ json: { cities: ["Amman", "Irbid", "Zarqa"].map((name) => ({ name, places: 12 })) } }),
  );
  await page.route("**/api/locations", (route) =>
    route.fulfill({
      json: {
        governorates: [
          {
            value: "Irbid",
            name_en: "Irbid",
            name_ar: "إربد",
            cities: [
              { value: "Irbid", name_en: "Irbid", name_ar: "إربد" },
              { value: "Ramtha", name_en: "Ramtha", name_ar: "الرمثا" },
            ],
          },
        ],
      },
    }),
  );
  await page.route("**/api/favorites/*", (route) => route.fulfill({ json: {} }));
  await page.route("**/api/jobs?*", (route) => {
    const parameters = new URL(route.request().url()).searchParams;
    const isEmpty = parameters.get("keywords") === "nothing";
    const pageNumber = Number(parameters.get("page"));
    return route.fulfill({
      json: {
        jobs: isEmpty ? [] : [job(pageNumber * 2 - 1), job(pageNumber * 2)],
        total: isEmpty ? 0 : 4,
        page: pageNumber,
        has_more: !isEmpty && pageNumber === 1,
        ignored: [],
      },
    });
  });
}

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).exclude("[data-live-announcer]").analyze();
  expect(violations.map(({ id, nodes }) => `${id} ${nodes[0]?.html}`)).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

for (const language of ["en", "ar"]) {
  for (const mode of ["light", "dark", "calm"]) {
    test(`home and jobs with content (${language}, ${mode})`, async ({ page }) => {
      await prepare(page, language, mode);
      await page.goto("/");
      await expect(page.locator("article")).toHaveCount(3);
      await expectAccessible(page);
      await page.goto("/jobs");
      await expect(page.locator("article")).toHaveCount(2);
      await expectAccessible(page);
    });
  }
}

test("search, filter, load more, save and go back", async ({ page, isMobile }) => {
  await prepare(page);
  await page.goto("/jobs");
  await page.getByRole("button", { name: "Load more jobs" }).click();
  await expect(page.locator("article")).toHaveCount(4);
  await page.getByRole("button", { name: "Save Accessibility tester 1", exact: true }).click();
  await expect(page.getByText("Saved Accessibility tester 1")).toBeVisible();
  if (isMobile) await page.getByRole("button", { name: "Filters", exact: true }).click();
  const fields = isMobile ? page.getByRole("dialog") : page.locator("main");
  await fields.getByRole("combobox", { name: /City/ }).pressSequentially("اربد");
  await expect
    .poll(() => page.getByRole("listbox").evaluate((list) => list.parentElement?.style.opacity ?? ""))
    .not.toBe("0");
  await expect(page.getByRole("option", { name: "Irbid", exact: true })).toBeInViewport();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(fields.getByRole("combobox", { name: /City/ })).toHaveValue("Irbid");
  await fields.getByRole("checkbox", { name: "Remote", exact: true }).check();
  if (isMobile) await expectAccessible(page);
  await fields.getByRole("button", { name: "Show results" }).click();
  await expect(page).toHaveURL(/\/jobs\?city=Irbid&job_type=remote$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/jobs$/);
  await page.getByRole("searchbox").fill("nothing");
  await page.getByRole("searchbox").press("Enter");
  await expect(page.getByText("No jobs match your search")).toBeVisible();
  await expectAccessible(page);
  await page
    .getByRole("heading", { name: "No jobs match your search" })
    .locator("..")
    .getByRole("button")
    .click();
  await expect(page.locator("article")).toHaveCount(4);
});

test("search with the keyboard only", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop only");
  await prepare(page);
  await page.goto("/jobs");
  await page.getByRole("searchbox").focus();
  await page.keyboard.type("tester");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/keywords=tester/);
  for (let presses = 0; presses < 60; presses += 1) {
    const name = await page.evaluate(() => document.activeElement?.textContent ?? "");
    if (name === "Accessibility tester 1") break;
    await page.keyboard.press("Tab");
  }
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/jobs\/1$/);
  await expect(page.locator("h1")).toBeFocused();
});

test("home leads to jobs, cities and employers", async ({ page }) => {
  await prepare(page);
  await page.goto("/");
  await page.getByRole("link", { name: "Irbid 12 places" }).click();
  await expect(page).toHaveURL(/\/map\?city=Irbid$/);
  await page.goBack();
  await page.getByRole("link", { name: "See all jobs" }).click();
  await expect(page).toHaveURL(/\/jobs$/);
});
