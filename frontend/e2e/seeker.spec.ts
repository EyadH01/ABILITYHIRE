import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const TEXTS = {
  en: {
    inProgress: /^In progress 2/,
    savedTile: /^Saved jobs 2/,
    status: "Application status",
    interview: "Interview",
    show: "Show applications",
    withdrawFrom: "Withdraw application: Web developer 1",
    question: "Withdraw your application?",
    withdraw: "Withdraw application",
    withdrawn: "Withdrew your application for Web developer 1",
    final: "You withdrew this application. This cannot be undone.",
    unavailable: "This job is no longer available",
    remove: "Remove Web developer 1 from saved jobs",
    undo: "Undo",
    saved: "Saved Web developer 1",
    noApplications: "You have not applied yet",
    noMatch: "No applications with this status",
    noSaved: "You have no saved jobs",
    noCity: "We do not know your city",
  },
  ar: {
    inProgress: /^قيد المتابعة 2/,
    savedTile: /^الوظائف المحفوظة 2/,
    status: "حالة الطلب",
    interview: "مقابلة",
    show: "اعرض الطلبات",
    withdrawFrom: "اسحب الطلب: Web developer 1",
    question: "هل تريد سحب طلبك؟",
    withdraw: "اسحب الطلب",
    withdrawn: "تم سحب طلبك على وظيفة Web developer 1",
    final: "لقد سحبت هذا الطلب، ولا يمكن التراجع عن ذلك.",
    unavailable: "هذه الوظيفة لم تعد متاحة",
    remove: "أزل Web developer 1 من الوظائف المحفوظة",
    undo: "تراجع",
    saved: "تم حفظ Web developer 1",
    noApplications: "لم تقدّم أي طلب بعد",
    noMatch: "لا طلبات بهذه الحالة",
    noSaved: "ليس لديك وظائف محفوظة",
    noCity: "لا نعرف مدينتك",
  },
};
type Language = keyof typeof TEXTS;
const LANGUAGES = Object.keys(TEXTS) as Language[];

const title = (id: number) => (id % 2 ? `Web developer ${id}` : `مطوّر واجهات ${id}`);

const job = (id: number) => ({
  id,
  title: title(id),
  description: "",
  city: "Amman",
  salary: 900,
  currency: "JOD",
  posted_on: "2026-11-20",
  status: "Open",
  disability_type: null,
  job_type: "remote",
  accommodations: ["flexible_hours", "assistive_technology_provided"],
  is_saved: true,
  has_applied: false,
});

const application = (id: number, status: string, hasJob = true) => ({
  job_id: id,
  applied_on: "2026-11-20",
  status,
  job: hasJob ? { title: title(id), city: "Amman", salary: 900, currency: "JOD", status: "Open" } : null,
});

const APPLICATIONS = [
  application(1, "interview"),
  application(2, "submitted"),
  application(3, "hired"),
  application(4, "not_selected", false),
];

async function prepare(page: Page, language: Language, { isEmpty = false, mode = "light" } = {}) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    ([lang, theme]) => {
      localStorage.setItem("abilityHireLang", lang ?? "en");
      localStorage.setItem("abilityHireMode", theme ?? "light");
    },
    [language, mode],
  );
  const applications = isEmpty ? [] : APPLICATIONS;
  const jobs = isEmpty ? [] : [job(1), job(2)];
  await page.route("**/api/messages", (route) => route.fulfill({ json: { messages: [] } }));
  await page.route("**/notifications/count", (route) => route.fulfill({ json: { unread_count: 3 } }));
  await page.route("**/api/auth/me", (route) =>
    route.fulfill({ json: { user: { id: 1, role: "seeker", first_name: "Sara" }, can_restore: false } }),
  );
  await page.route("**/api/seeker/dashboard", (route) =>
    route.fulfill({
      json: {
        applications: applications.length,
        in_progress: isEmpty ? 0 : 2,
        saved_jobs: jobs.length,
        unread_notifications: 3,
        latest_applications: applications.slice(0, 3),
      },
    }),
  );
  await page.route("**/api/seeker/recommended-jobs", (route) =>
    route.fulfill({ json: { jobs, city: isEmpty ? null : "Amman" } }),
  );
  await page.route("**/api/applications?*", (route) => {
    const status = new URL(route.request().url()).searchParams.get("status");
    const found = applications.filter(
      (one) =>
        !status ||
        one.status === status ||
        (status === "in_progress" && ["interview", "submitted"].includes(one.status)),
    );
    return route.fulfill({ json: { applications: found, total: found.length, page: 1, pages: 1 } });
  });
  await page.route("**/api/applications/*/withdraw", (route) =>
    route.fulfill({ json: { status: "withdrawn" } }),
  );
  await page.route("**/api/saved-jobs?*", (route) =>
    route.fulfill({ json: { jobs, total: jobs.length, page: 1, pages: 1 } }),
  );
  await page.route("**/api/favorites/*", (route) => route.fulfill({ json: {} }));
}

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).exclude("[data-live-announcer]").analyze();
  expect(violations.map(({ id, nodes }) => `${id} ${nodes[0]?.html}`)).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

async function pressTabUntil(page: Page, name: string) {
  for (let presses = 0; presses < 80; presses += 1) {
    const focused = await page.evaluate(() => {
      const element = document.activeElement;
      return element?.getAttribute("aria-label") ?? element?.textContent ?? "";
    });
    if (focused === name) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`${name} was never focused`);
}

for (const language of LANGUAGES) {
  const texts = TEXTS[language];

  test(`dashboard, applications, withdrawing, saved jobs and undo (${language})`, async ({ page }) => {
    await prepare(page, language);
    await page.goto("/dashboard");
    await expect(page.locator("article")).toHaveCount(2);
    await expectAccessible(page);
    await page.getByRole("link", { name: texts.inProgress }).click();
    await expect(page).toHaveURL(/\/applications\?status=in_progress$/);
    await expect(page.locator("h1")).toBeFocused();
    await expect(page.locator("main section li")).toHaveCount(2);
    await page.getByLabel(texts.status).selectOption({ label: texts.interview });
    await page.getByRole("button", { name: texts.show }).click();
    await expect(page).toHaveURL(/\?status=interview$/);
    await expect(page.locator("main section li")).toHaveCount(1);
    await expectAccessible(page);

    await page.getByRole("button", { name: texts.withdrawFrom }).click();
    const dialog = page.getByRole("alertdialog", { name: texts.question });
    await expect(dialog).toBeVisible();
    await expectAccessible(page);
    await dialog.getByRole("button", { name: texts.withdraw }).click();
    await expect(page.getByText(texts.withdrawn)).toBeVisible();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText(texts.final)).toBeVisible();
    await expect(page.getByRole("link", { name: title(1) })).toBeFocused();
    await expectAccessible(page);

    await page.goto("/dashboard");
    await page.getByRole("link", { name: texts.savedTile }).click();
    await expect(page).toHaveURL(/\/saved$/);
    await page.getByRole("button", { name: texts.remove }).click();
    const undo = page.getByRole("button", { name: texts.undo });
    await expect(undo).toBeFocused();
    await expectAccessible(page);
    await undo.click();
    await expect(page.getByText(texts.saved)).toBeVisible();
    await expect(page.getByRole("link", { name: title(1) })).toBeFocused();
    await expectAccessible(page);
  });

  test(`empty pages lead somewhere (${language})`, async ({ page }) => {
    await prepare(page, language, { isEmpty: true });
    for (const [path, text] of [
      ["/dashboard", texts.noApplications],
      ["/dashboard", texts.noCity],
      ["/applications", texts.noApplications],
      ["/applications?status=hired", texts.noMatch],
      ["/saved", texts.noSaved],
    ] as const) {
      await page.goto(path);
      await expect(page.getByText(text)).toBeVisible();
      await expectAccessible(page);
    }
  });

  for (const mode of ["dark", "calm"]) {
    test(`pages with content (${language}, ${mode})`, async ({ page }) => {
      await prepare(page, language, { mode });
      for (const path of ["/dashboard", "/applications", "/saved"]) {
        await page.goto(path);
        await expect(page.locator("main li h3").first()).toBeVisible();
        await expectAccessible(page);
      }
    });
  }

  test(`lists that cannot be loaded (${language})`, async ({ page }) => {
    await prepare(page, language);
    for (const api of ["seeker/*", "applications?*", "saved-jobs?*"])
      await page.route(`**/api/${api}`, (route) => route.fulfill({ status: 400, json: {} }));
    for (const path of ["/dashboard", "/applications", "/saved"]) {
      await page.goto(path);
      await expect(page.getByRole("alert").first()).toBeVisible();
      await expectAccessible(page);
    }
  });
}

test("a removed job is explained", async ({ page }) => {
  await prepare(page, "en");
  await page.goto("/applications");
  await expect(page.getByRole("heading", { name: TEXTS.en.unavailable })).toBeVisible();
});

test("withdraw, remove and undo with the keyboard only", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop only");
  await prepare(page, "en");
  const texts = TEXTS.en;
  await page.goto("/applications");
  await expect(page.locator("main section li")).toHaveCount(4);
  await page.getByLabel(texts.status).focus();
  await page.keyboard.type("Interview");
  await pressTabUntil(page, texts.show);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\?status=interview$/);
  await expect(page.locator("main section li")).toHaveCount(1);
  await pressTabUntil(page, texts.withdrawFrom);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: texts.withdrawFrom })).toBeFocused();
  await page.keyboard.press("Enter");
  await pressTabUntil(page, texts.withdraw);
  await page.keyboard.press("Enter");
  await expect(page.getByText(texts.withdrawn)).toBeVisible();
  await expect(page.getByRole("link", { name: title(1) })).toBeFocused();

  await page.goto("/saved");
  await expect(page.locator("article")).toHaveCount(2);
  await pressTabUntil(page, texts.remove);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: texts.undo })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("link", { name: title(1) })).toBeFocused();
});
