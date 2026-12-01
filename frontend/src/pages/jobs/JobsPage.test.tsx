import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Job } from "../../jobs/job";
import { countFilters, readFilters, writeFilters } from "../../jobs/jobFilters";
import { mockServer, openApp, SEEKER } from "../../test/openApp";
import { accessibilityProblems } from "../../test/renderWithApp";

function job(id: number, changes: Partial<Job> = {}): Job {
  return {
    id,
    title: `Job ${id}`,
    description: "",
    city: "Amman",
    salary: 900,
    currency: "JOD",
    posted_on: "2026-11-20",
    status: "Open",
    disability_type: "Other",
    job_type: "remote",
    accommodations: ["flexible_hours"],
    is_saved: false,
    has_applied: false,
    ...changes,
  };
}

const page = (jobs: Job[], changes = {}) => ({
  jobs,
  total: jobs.length,
  page: 1,
  has_more: false,
  ignored: [],
  ...changes,
});
const SIGNED_IN = {
  "/api/auth/me": [200, { user: SEEKER, can_restore: false }] as [number, unknown],
  "/api/jobs/filters": [200, { disability_types: ["Deafness"] }] as [number, unknown],
};

describe("jobs page", () => {
  it("is open to visitors and sends them to sign in to save", async () => {
    mockServer({ "/api/jobs": [200, page([job(1)])] });
    const router = await openApp("/jobs?city=Irbid");
    await userEvent.click(await screen.findByRole("button", { name: "Save Job 1" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    expect(new URLSearchParams(router.state.location.search).get("next")).toBe("/jobs?city=Irbid&save=1");
  });

  it("finishes saving after signing in, once", async () => {
    const server = mockServer({
      ...SIGNED_IN,
      "/api/jobs": [200, page([job(1)])],
      "/api/favorites/1": [200, {}],
    });
    const router = await openApp("/jobs?city=Irbid&save=1");
    expect(await screen.findByText("Saved Job 1")).toBeTruthy();
    expect(router.state.location.search).toBe("?city=Irbid");
    expect(server.sentPaths().filter((path) => path.includes("/api/favorites"))).toEqual([
      "PUT /api/favorites/1",
    ]);
  });

  it("does not save again what is already saved", async () => {
    const server = mockServer({ ...SIGNED_IN, "/api/jobs": [200, page([job(1, { is_saved: true })])] });
    const router = await openApp("/jobs?save=1");
    await waitFor(() => expect(router.state.location.search).toBe(""));
    expect(server.sentPaths().some((path) => path.includes("/api/favorites"))).toBe(false);
  });

  it("shows results, says how many and is accessible", async () => {
    mockServer({ ...SIGNED_IN, "/api/jobs": [200, page([job(1), job(2, { has_applied: true })])] });
    await openApp("/jobs");
    expect((await screen.findByText("2 jobs found")).closest("[role=status]")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Job 1" }).getAttribute("href")).toBe("/jobs/1");
    expect(screen.getByText("You applied")).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("reads every filter from the address", async () => {
    const server = mockServer({ ...SIGNED_IN, "/api/jobs": [200, page([])] });
    await openApp(
      "/jobs?keywords=web&city=Irbid&min_salary=500&job_type=remote&job_type=contract&accommodation=quiet_workspace",
    );
    await screen.findByText("No jobs found");
    const sent = server.sentPaths().find((path) => path.startsWith("GET /api/jobs?"));
    expect(sent).toBe(
      "GET /api/jobs?keywords=web&city=Irbid&min_salary=500&job_type=remote&job_type=contract&accommodation=quiet_workspace&page=1",
    );
    expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe("web");
    expect(screen.getByRole("button", { name: "Filters, 5 chosen" })).toBeTruthy();
  });

  it("searches on submit, not on each key, and keeps filters in the address", async () => {
    const server = mockServer({ ...SIGNED_IN, "/api/jobs": [200, page([job(1)])] });
    const router = await openApp("/jobs");
    await screen.findByText("1 job found");
    const before = server.sentPaths().length;
    await userEvent.type(screen.getByRole("searchbox"), "tester");
    await userEvent.click(screen.getByRole("checkbox", { name: "Remote" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Flexible hours" }));
    expect(server.sentPaths()).toHaveLength(before);
    await userEvent.click(screen.getByRole("button", { name: "Show results" }));
    await waitFor(() =>
      expect(router.state.location.search).toBe(
        "?keywords=tester&job_type=remote&accommodation=flexible_hours",
      ),
    );
    await router.navigate(-1);
    await waitFor(() => expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe(""));
  });

  it("offers a way out when nothing matches", async () => {
    mockServer({ ...SIGNED_IN, "/api/jobs": [200, page([])] });
    const router = await openApp("/jobs?keywords=nothing&city=Irbid");
    await screen.findByText("No jobs match your search");
    const empty = screen.getByText("No jobs match your search").parentElement as HTMLElement;
    await userEvent.click(within(empty).getByRole("button", { name: "Clear filters" }));
    await waitFor(() => expect(router.state.location.search).toBe(""));
  });

  it("explains an invalid salary", async () => {
    mockServer({ ...SIGNED_IN, "/api/jobs": [200, page([job(1)], { ignored: ["min_salary"] })] });
    await openApp("/jobs?min_salary=lots");
    expect(await screen.findByText("Write the salary as a whole number, for example 500")).toBeTruthy();
  });

  it("loads more jobs", async () => {
    mockServer({
      ...SIGNED_IN,
      "/api/jobs": (path) =>
        path.endsWith("page=1")
          ? [200, page([job(1)], { total: 2, has_more: true })]
          : [200, page([job(2)], { total: 2, page: 2 })],
    });
    await openApp("/jobs");
    await userEvent.click(await screen.findByRole("button", { name: "Load more jobs" }));
    expect(await screen.findByRole("link", { name: "Job 2" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Job 1" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Load more jobs" })).toBeNull();
  });

  it.each([
    [false, "PUT", "Save Job 1", "Saved Job 1", "Remove Job 1 from saved jobs"],
    [true, "DELETE", "Remove Job 1 from saved jobs", "Removed Job 1 from saved jobs", "Save Job 1"],
  ])("changes a favorite (saved: %s)", async (is_saved, method, button, message, nextButton) => {
    const server = mockServer({
      ...SIGNED_IN,
      "/api/jobs": [200, page([job(1, { is_saved })])],
      "/api/favorites/1": [200, {}],
    });
    await openApp("/jobs");
    await userEvent.click(await screen.findByRole("button", { name: button }));
    expect(await screen.findByText(message)).toBeTruthy();
    expect(server.sentPaths()).toContain(`${method} /api/favorites/1`);
    expect(await screen.findByRole("button", { name: nextButton })).toBeTruthy();
  });

  it("says when a favorite could not be changed", async () => {
    mockServer({ ...SIGNED_IN, "/api/jobs": [200, page([job(1)])], "/api/favorites/1": [500, {}] });
    await openApp("/jobs");
    await userEvent.click(await screen.findByRole("button", { name: "Save Job 1" }));
    expect(
      await screen.findByText("Something went wrong. Check your connection and try again."),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save Job 1" })).toBeTruthy();
  });

  it("offers to try again after an error", async () => {
    let isBroken = true;
    mockServer({ ...SIGNED_IN, "/api/jobs": () => (isBroken ? [400, {}] : [200, page([job(1)])]) });
    await openApp("/jobs");
    const retry = await screen.findByRole("button", { name: "Try again" });
    isBroken = false;
    await userEvent.click(retry);
    expect(await screen.findByText("1 job found")).toBeTruthy();
  });

  it("works in Arabic", async () => {
    mockServer({ ...SIGNED_IN, "/api/jobs": [200, page([job(1), job(2), job(3)])] });
    await openApp("/jobs", { language: "ar" });
    expect(await screen.findByText("وجدنا 3 وظائف")).toBeTruthy();
    expect(screen.getAllByText("عن بُعد").length).toBeGreaterThan(0);
    expect(await accessibilityProblems()).toEqual([]);
  });
});

describe("filters in the address", () => {
  it("accept the names used by the old page and drop unknown values", () => {
    const filters = readFilters(
      new URLSearchParams("location=Irbid&minSalary=5&disabilityType=Deafness&job_type=x&accommodation=y"),
    );
    expect(filters).toMatchObject({
      city: "Irbid",
      minSalary: "5",
      disabilityType: "Deafness",
      jobTypes: [],
      accommodations: [],
    });
    expect(countFilters(filters)).toBe(3);
  });

  it("survive a round trip", () => {
    const address =
      "keywords=a&city=b&min_salary=1&disability_type=c&job_type=remote&accommodation=flexible_hours";
    expect(writeFilters(readFilters(new URLSearchParams(address))).toString()).toBe(address);
  });
});
