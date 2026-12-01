import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { SeekerApplication } from "../../api/seeker";
import type { ApplicationStatus } from "../../applications/applicationStatus";
import type { Job } from "../../jobs/job";
import { mockServer, openApp, SEEKER } from "../../test/openApp";
import { accessibilityProblems } from "../../test/renderWithApp";

type Reply = [number, unknown];

const application = (
  job_id: number,
  status: ApplicationStatus = "submitted",
  changes: Partial<SeekerApplication> = {},
): SeekerApplication => ({
  job_id,
  applied_on: "2026-11-20",
  status,
  job: { title: `Job ${job_id}`, city: "Amman", salary: 900, currency: "JOD", status: "Open" },
  ...changes,
});

const job = (id: number, changes: Partial<Job> = {}): Job => ({
  id,
  title: `Job ${id}`,
  description: "",
  city: "Amman",
  salary: 900,
  currency: "JOD",
  posted_on: "2026-11-20",
  status: "Open",
  disability_type: null,
  job_type: null,
  accommodations: ["flexible_hours"],
  is_saved: true,
  has_applied: false,
  ...changes,
});

const applicationPage = (applications: SeekerApplication[], changes = {}): Reply => [
  200,
  { applications, total: applications.length, page: 1, pages: 1, ...changes },
];
const savedPage = (jobs: Job[], changes = {}): Reply => [
  200,
  { jobs, total: jobs.length, page: 1, pages: 1, ...changes },
];
const signedInAs = (role: "seeker" | "publisher") => ({
  "/api/auth/me": [200, { user: { ...SEEKER, role }, can_restore: false }] as Reply,
});
const SIGNED_IN = signedInAs("seeker");
const DASHBOARD = {
  applications: 4,
  in_progress: 2,
  saved_jobs: 3,
  unread_notifications: 5,
  latest_applications: [application(1, "interview"), application(2, "submitted", { job: null })],
};
const EMPTY_DASHBOARD = {
  applications: 0,
  in_progress: 0,
  saved_jobs: 0,
  unread_notifications: 0,
  latest_applications: [],
};
const recommended = (jobs: Job[], city: string | null = "Amman"): Reply => [200, { jobs, city }];

describe("seeker dashboard", () => {
  it("greets, counts, and shows applications and recommended jobs", async () => {
    mockServer({
      ...SIGNED_IN,
      "/notifications/count": [200, { unread_count: 6 }],
      "/api/seeker/dashboard": [200, DASHBOARD],
      "/api/seeker/recommended-jobs": recommended([job(9, { is_saved: false })]),
    });
    await openApp("/dashboard");
    expect(await screen.findByText("Hello Sara, here is what is new.")).toBeTruthy();
    const tile = async (name: RegExp) => (await screen.findByRole("link", { name })).getAttribute("href");
    expect(await tile(/^Applications 4/)).toBe("/applications");
    expect(await tile(/^In progress 2/)).toBe("/applications?status=in_progress");
    expect(await tile(/^Saved jobs 3/)).toBe("/saved");
    expect(await tile(/^Unread notifications 6/)).toBe("/notifications");
    expect(screen.getByText("Interview")).toBeTruthy();
    expect(screen.getByText("This job is no longer available")).toBeTruthy();
    expect((await screen.findByRole("link", { name: "Job 9" })).getAttribute("href")).toBe("/jobs/9");
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("updates after saving a recommended job", async () => {
    let isSaved = false;
    mockServer({
      ...SIGNED_IN,
      "/api/seeker/dashboard": () => [200, { ...DASHBOARD, saved_jobs: isSaved ? 4 : 3 }],
      "/api/seeker/recommended-jobs": () => recommended([job(9, { is_saved: isSaved })]),
      "/api/favorites/9": () => {
        isSaved = true;
        return [200, {}];
      },
    });
    await openApp("/dashboard");
    await userEvent.click(await screen.findByRole("button", { name: "Save Job 9" }));
    expect(await screen.findByRole("button", { name: "Remove Job 9 from saved jobs" })).toBeTruthy();
    expect(await screen.findByRole("link", { name: /^Saved jobs 4/ })).toBeTruthy();
  });

  it.each([
    ["Amman", "No open jobs in Amman right now", "See all jobs", "/jobs"],
    [null, "We do not know your city", "Add your city", "/account"],
  ])("offers a next step when there is nothing yet (city: %s)", async (city, title, link, address) => {
    mockServer({
      ...SIGNED_IN,
      "/api/seeker/dashboard": [200, EMPTY_DASHBOARD],
      "/api/seeker/recommended-jobs": recommended([], city),
    });
    await openApp("/dashboard");
    expect(await screen.findByText("You have not applied yet")).toBeTruthy();
    expect(await screen.findByText(title)).toBeTruthy();
    expect(screen.getByRole("link", { name: link }).getAttribute("href")).toBe(address);
    expect(screen.queryByRole("link", { name: "See all applications" })).toBeNull();
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("offers to try each part again", async () => {
    let isBroken = true;
    mockServer({
      ...SIGNED_IN,
      "/api/seeker/dashboard": () => (isBroken ? [400, {}] : [200, DASHBOARD]),
      "/api/seeker/recommended-jobs": () => (isBroken ? [400, {}] : recommended([job(9)])),
    });
    await openApp("/dashboard");
    await waitFor(() => expect(screen.getAllByRole("button", { name: "Try again" })).toHaveLength(2));
    isBroken = false;
    for (const button of screen.getAllByRole("button", { name: "Try again" })) await userEvent.click(button);
    expect(await screen.findByRole("link", { name: "Job 1" })).toBeTruthy();
    expect(await screen.findByRole("link", { name: "Job 9" })).toBeTruthy();
  });

  it("works in Arabic", async () => {
    mockServer({
      ...SIGNED_IN,
      "/api/seeker/dashboard": [200, DASHBOARD],
      "/api/seeker/recommended-jobs": recommended([job(9)]),
    });
    await openApp("/dashboard", { language: "ar" });
    expect(await screen.findByText("مرحبًا Sara، هذه آخر مستجداتك.")).toBeTruthy();
    expect(await screen.findByText("هذه الوظيفة لم تعد متاحة")).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
  });
});

describe("my applications", () => {
  it("shows every detail, explains final ones and is accessible", async () => {
    mockServer({
      ...SIGNED_IN,
      "/api/applications": applicationPage([
        application(1),
        application(2, "hired"),
        application(3, "not_selected"),
        application(4, "withdrawn"),
        application(5, "viewed", { job: null }),
      ]),
    });
    await openApp("/applications");
    expect((await screen.findByText("5 applications")).closest("[role=status]")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Job 1" }).getAttribute("href")).toBe("/jobs/1");
    expect(screen.getAllByText("900 JOD")).toHaveLength(4);
    expect(screen.getAllByText("Open")).toHaveLength(4);
    expect(screen.getAllByText("20 Nov 2026")).toHaveLength(5);
    expect(screen.getAllByRole("button", { name: /^Withdraw application/ })).toHaveLength(1);
    expect(screen.getByText("You were hired, so this application cannot be withdrawn.")).toBeTruthy();
    expect(
      screen.getByText("The employer has decided, so this application cannot be withdrawn."),
    ).toBeTruthy();
    expect(screen.getByText("You withdrew this application. This cannot be undone.")).toBeTruthy();
    expect(screen.getByText("This job is no longer available")).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("filters on submit, keeps the filter in the address and starts at page one", async () => {
    const server = mockServer({ ...SIGNED_IN, "/api/applications": applicationPage([application(1)]) });
    const router = await openApp("/applications?page=2");
    await screen.findByText("1 application");
    await userEvent.selectOptions(screen.getByLabelText(/Application status/), "Interview");
    expect(router.state.location.search).toBe("?page=2");
    await userEvent.click(screen.getByRole("button", { name: "Show applications" }));
    await waitFor(() => expect(router.state.location.search).toBe("?status=interview"));
    expect(server.sentPaths()).toContain("GET /api/applications?page=1&status=interview");
    await router.navigate(-1);
    await waitFor(() =>
      expect((screen.getByLabelText(/Application status/) as HTMLSelectElement).value).toBe(""),
    );
  });

  it("ignores an unknown status in the address", async () => {
    const server = mockServer({ ...SIGNED_IN, "/api/applications": applicationPage([application(1)]) });
    await openApp("/applications?status=lost");
    await screen.findByText("1 application");
    expect(server.sentPaths()).toContain("GET /api/applications?page=1");
  });

  it.each([
    ["", "You have not applied yet", "Find a job", "/jobs"],
    ["?status=hired", "No applications with this status", "Show all applications", "/applications"],
  ])("offers a next step when the list is empty (%s)", async (search, title, link, address) => {
    mockServer({ ...SIGNED_IN, "/api/applications": applicationPage([]) });
    await openApp(`/applications${search}`);
    expect(await screen.findByText(title)).toBeTruthy();
    expect(screen.getByRole("link", { name: link }).getAttribute("href")).toBe(address);
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("moves between pages and puts the focus on the results", async () => {
    mockServer({
      ...SIGNED_IN,
      "/api/applications": (path) => {
        const page = path.includes("page=2") ? 2 : 1;
        return applicationPage([application(page)], { total: 11, page, pages: 2 });
      },
    });
    const router = await openApp("/applications?status=submitted");
    await userEvent.click(await screen.findByRole("button", { name: "Next page" }));
    expect(router.state.location.search).toBe("?status=submitted&page=2");
    expect(await screen.findByRole("link", { name: "Job 2" })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2, name: "11 applications" }));
    await userEvent.click(screen.getByRole("button", { name: "Previous page" }));
    await waitFor(() => expect(router.state.location.search).toBe("?status=submitted"));
  });

  it("withdraws after a question, updates the status and keeps the place", async () => {
    const server = mockServer({
      ...SIGNED_IN,
      "/api/applications": applicationPage([application(1), application(2)]),
      "/api/applications/1/withdraw": [200, { status: "withdrawn" }],
    });
    await openApp("/applications?status=submitted");
    await userEvent.click(await screen.findByRole("button", { name: "Withdraw application: Job 1" }));
    const dialog = screen.getByRole("alertdialog", { name: "Withdraw your application?" });
    expect(within(dialog).getByText(/Your application for Job 1/)).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
    expect(server.sentPaths().some((path) => path.startsWith("POST"))).toBe(false);
    await userEvent.click(within(dialog).getByRole("button", { name: "Withdraw application" }));
    expect(await screen.findByText("Withdrew your application for Job 1")).toBeTruthy();
    expect(server.sentPaths()).toContain("POST /api/applications/1/withdraw");
    expect(await screen.findByText("You withdrew this application. This cannot be undone.")).toBeTruthy();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("link", { name: "Job 1" })));
  });

  it("changes nothing when the question is cancelled", async () => {
    const server = mockServer({ ...SIGNED_IN, "/api/applications": applicationPage([application(1)]) });
    await openApp("/applications");
    const opener = await screen.findByRole("button", { name: "Withdraw application: Job 1" });
    await userEvent.click(opener);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(server.sentPaths().some((path) => path.startsWith("POST"))).toBe(false);
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it.each([
    [409, "application_final", "This application already has a final status, so it cannot be withdrawn."],
    [404, "application_not_found", "This application no longer exists."],
    [500, "error", "Something went wrong. Check your connection and try again."],
  ])("says why withdrawing failed (%s)", async (status, code, text) => {
    const server = mockServer({
      ...SIGNED_IN,
      "/api/applications": applicationPage([application(1)]),
      "/api/applications/1/withdraw": [status, { error: { code, message: "" } }],
    });
    await openApp("/applications");
    await userEvent.click(await screen.findByRole("button", { name: "Withdraw application: Job 1" }));
    await userEvent.click(screen.getByRole("button", { name: "Withdraw application" }));
    expect(await screen.findByText(text)).toBeTruthy();
    expect(screen.queryByRole("alertdialog")).toBeNull();
    const reads = () => server.sentPaths().filter((path) => path.startsWith("GET /api/applications"));
    await waitFor(() => expect(reads()).toHaveLength(2));
  });

  it("can be refreshed and tried again", async () => {
    let isBroken = true;
    mockServer({
      ...SIGNED_IN,
      "/api/applications": () => (isBroken ? [400, {}] : applicationPage([application(1)])),
    });
    await openApp("/applications");
    const retry = await screen.findByRole("button", { name: "Try again" });
    isBroken = false;
    await userEvent.click(retry);
    expect(await screen.findByText("1 application")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(await screen.findByText("1 application")).toBeTruthy();
  });

  it("works in Arabic", async () => {
    mockServer({ ...SIGNED_IN, "/api/applications": applicationPage([application(1), application(2)]) });
    await openApp("/applications", { language: "ar" });
    expect(await screen.findByText("طلبان")).toBeTruthy();
    expect(screen.getAllByText("900 دينار")).toHaveLength(2);
    expect(await accessibilityProblems()).toEqual([]);
  });
});

describe("saved jobs", () => {
  it.each(["seeker", "publisher"] as const)("lists the jobs saved by a %s", async (role) => {
    mockServer({ ...signedInAs(role), "/api/saved-jobs": savedPage([job(1), job(2, { status: "Closed" })]) });
    await openApp("/saved");
    expect((await screen.findByText("2 saved jobs")).closest("[role=status]")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Job 1" }).getAttribute("href")).toBe("/jobs/1");
    expect(screen.getByText("Closed")).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("removes a job, keeps an undo in its place and moves the focus", async () => {
    const server = mockServer({
      ...SIGNED_IN,
      "/api/saved-jobs": savedPage([job(1), job(2)]),
      "/api/favorites/1": [200, {}],
    });
    await openApp("/saved");
    await userEvent.click(await screen.findByRole("button", { name: "Remove Job 1 from saved jobs" }));
    const undo = await screen.findByRole("button", { name: "Undo", description: /Job 1/ });
    expect(server.sentPaths()).toContain("DELETE /api/favorites/1");
    await waitFor(() => expect(document.activeElement).toBe(undo));
    expect(screen.getByText("1 saved job")).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
    await userEvent.click(undo);
    const link = await screen.findByRole("link", { name: "Job 1" });
    expect(server.sentPaths()).toContain("PUT /api/favorites/1");
    expect(await screen.findByText("Saved Job 1")).toBeTruthy();
    expect(screen.getByText("2 saved jobs")).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(link));
  });

  it("keeps the job when removing fails", async () => {
    mockServer({ ...SIGNED_IN, "/api/saved-jobs": savedPage([job(1)]), "/api/favorites/1": [500, {}] });
    await openApp("/saved");
    await userEvent.click(await screen.findByRole("button", { name: "Remove Job 1 from saved jobs" }));
    expect(
      await screen.findByText("Something went wrong. Check your connection and try again."),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Job 1" })).toBeTruthy();
  });

  it("counts a job once when the button is pressed twice", async () => {
    mockServer({
      ...SIGNED_IN,
      "/api/saved-jobs": savedPage([job(1), job(2)]),
      "/api/favorites/1": [200, {}],
    });
    await openApp("/saved");
    await userEvent.dblClick(await screen.findByRole("button", { name: "Remove Job 1 from saved jobs" }));
    await screen.findByRole("button", { name: "Undo" });
    expect(screen.getByText("1 saved job")).toBeTruthy();
  });

  it("leads to the jobs when nothing is saved", async () => {
    mockServer({ ...SIGNED_IN, "/api/saved-jobs": savedPage([]) });
    await openApp("/saved");
    expect(await screen.findByText("You have no saved jobs")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Find a job" }).getAttribute("href")).toBe("/jobs");
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("moves between pages and puts the focus on the results", async () => {
    const server = mockServer({
      ...SIGNED_IN,
      "/api/saved-jobs": (path) => {
        const page = path.includes("page=2") ? 2 : 1;
        return savedPage([job(page)], { total: 13, page, pages: 2 });
      },
    });
    const router = await openApp("/saved");
    await userEvent.click(await screen.findByRole("button", { name: "Next page" }));
    expect(await screen.findByRole("link", { name: "Job 2" })).toBeTruthy();
    expect(router.state.location.search).toBe("?page=2");
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2, name: "13 saved jobs" }));
    expect(server.sentPaths()).toContain("GET /api/saved-jobs?page=2");
  });

  it("can be refreshed and tried again", async () => {
    let isBroken = true;
    mockServer({ ...SIGNED_IN, "/api/saved-jobs": () => (isBroken ? [400, {}] : savedPage([job(1)])) });
    await openApp("/saved?page=x");
    const retry = await screen.findByRole("button", { name: "Try again" });
    isBroken = false;
    await userEvent.click(retry);
    expect(await screen.findByText("1 saved job")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(await screen.findByText("1 saved job")).toBeTruthy();
  });

  it("works in Arabic", async () => {
    mockServer({ ...SIGNED_IN, "/api/saved-jobs": savedPage([job(1), job(2), job(3)]) });
    await openApp("/saved", { language: "ar" });
    expect(await screen.findByText("3 وظائف محفوظة")).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
  });
});
