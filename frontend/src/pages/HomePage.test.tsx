import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mockServer, openApp } from "../test/openApp";
import { accessibilityProblems } from "../test/renderWithApp";

const JOB = {
  id: 7,
  title: "Tester",
  description: "",
  city: "Amman",
  salary: 900,
  currency: "JOD",
  posted_on: "2026-11-20",
  status: "Open",
  disability_type: null,
  job_type: null,
  accommodations: [],
  is_saved: false,
  has_applied: false,
};
const CITIES = [
  { name: "Amman", places: 12 },
  { name: "Ma'an", places: 0 },
  { name: "New city", places: 1 },
];

describe("home page", () => {
  it("shows new jobs and the cities of the map", async () => {
    mockServer({
      "/api/jobs/featured": [200, { jobs: [JOB] }],
      "/api/map/cities": [200, { cities: CITIES }],
    });
    await openApp("/");
    expect((await screen.findByRole("link", { name: "Tester" })).getAttribute("href")).toBe("/jobs/7");
    expect((await screen.findByRole("link", { name: "Amman 12 places" })).getAttribute("href")).toBe(
      "/map?city=Amman",
    );
    expect(screen.getByRole("link", { name: "Ma'an No places recorded yet" }).getAttribute("href")).toBe(
      "/map?city=Ma'an",
    );
    expect(screen.getByRole("link", { name: "New city 1 place" })).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("uses Arabic city names and plurals", async () => {
    mockServer({ "/api/map/cities": [200, { cities: CITIES }] });
    await openApp("/", { language: "ar" });
    expect(await screen.findByRole("link", { name: "عمّان 12 مكانًا" })).toBeTruthy();
  });

  it("stays complete when nothing can be loaded", async () => {
    mockServer({});
    await openApp("/");
    expect(screen.getByRole("link", { name: "Find a job" })).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
  });
});
