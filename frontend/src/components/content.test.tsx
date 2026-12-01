import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { formatDate, formatDistance, formatSalary } from "../i18n/format";
import type { Job } from "../jobs/job";
import { JobCard } from "../jobs/JobCard";
import { platform } from "../platform";
import { accessibilityProblems, renderWithApp } from "../test/renderWithApp";
import { Breadcrumbs } from "./Breadcrumbs";
import { Button } from "./Button";
import { ButtonLink } from "./ButtonLink";
import { DataTable } from "./DataTable";
import { EmptyState } from "./EmptyState";
import { IconButton } from "./IconButton";
import { Pagination } from "./Pagination";
import { PlaceCard, type Place } from "./PlaceCard";
import { RefreshableList } from "./RefreshableList";
import { Skeleton } from "./Skeleton";
import { StatusPill } from "./StatusPill";
import { STATUS_TONES } from "./statusTone";

const JOB: Job = {
  id: 7,
  title: "Tester",
  city: "Amman",
  salary: 900,
  currency: "JOD",
  posted_on: "2026-11-20",
  status: "Open",
  disability_type: "Visual impairment",
  description: "",
  job_type: "remote",
  accommodations: ["flexible_hours"],
  is_saved: false,
  has_applied: false,
};
const PLACE: Place = {
  id: 1,
  name: "Center",
  category: "clinics",
  features: ["Ramp", "Elevator"],
  address: "Street 1",
  phoneNumber: "0790000000",
  latitude: 31.9,
  longitude: 35.9,
  distanceMeters: 1240,
};

describe("buttons", () => {
  it.each(["primary", "secondary", "ghost", "danger", "link", "onBand"] as const)(
    "%s runs its action",
    async (variant) => {
      const onPress = vi.fn();
      renderWithApp(
        <Button variant={variant} onPress={onPress}>
          Save
        </Button>,
      );
      await userEvent.click(screen.getByRole("button", { name: "Save" }));
      expect(onPress).toHaveBeenCalledOnce();
      expect(await accessibilityProblems()).toEqual([]);
    },
  );

  it("keeps focus, announces loading and ignores presses while loading", async () => {
    const onPress = vi.fn();
    renderWithApp(
      <Button isLoading onPress={onPress}>
        Save
      </Button>,
    );
    const button = screen.getByRole("button", { name: /Save.*Loading/ });
    button.focus();
    await userEvent.keyboard("{Enter}");
    expect(document.activeElement).toBe(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("IconButton is named and reports its pressed state", async () => {
    renderWithApp(<IconButton label="Save job" isPressed icon={<svg aria-hidden />} />);
    expect(screen.getByRole("button", { name: "Save job", pressed: true })).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("ButtonLink stays a link", () => {
    renderWithApp(<ButtonLink to="/jobs">Find a job</ButtonLink>);
    expect(screen.getByRole("link", { name: "Find a job" }).getAttribute("href")).toBe("/jobs");
  });
});

describe("JobCard", () => {
  it("links to the job and shows every fact in words", async () => {
    renderWithApp(<JobCard job={JOB} />);
    expect(screen.getByRole("link", { name: "Tester" }).getAttribute("href")).toBe("/jobs/7");
    for (const text of ["Amman", "900 JOD", "Open", "Remote", "Flexible hours"]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(document.querySelector("time")?.dateTime).toBe("2026-11-20");
  });

  it.each([
    [false, "Save Tester"],
    [true, "Remove Tester from saved jobs"],
  ])("names the save button by its state (saved: %s)", async (isSaved, name) => {
    const onToggleSaved = vi.fn();
    renderWithApp(<JobCard job={{ ...JOB, is_saved: isSaved }} onToggleSaved={onToggleSaved} />);
    await userEvent.click(screen.getByRole("button", { name }));
    expect(onToggleSaved).toHaveBeenCalledOnce();
  });

  it.each([
    ["مطوّر واجهات", "ar"],
    ["Tester", "en"],
  ])("marks the language and direction of the title %s", (title, language) => {
    renderWithApp(<JobCard job={{ ...JOB, title }} />);
    const link = screen.getByRole("link", { name: title });
    expect(link.getAttribute("lang")).toBe(language);
    expect(link.getAttribute("dir")).toBe("auto");
  });

  it("hides what is not known and never shows an impairment", () => {
    renderWithApp(<JobCard job={{ ...JOB, job_type: null, accommodations: [], has_applied: true }} />);
    expect(screen.queryByText("Job type")).toBeNull();
    expect(screen.getByText("Accessibility details: ask the employer")).toBeTruthy();
    expect(screen.getByText("You applied")).toBeTruthy();
    expect(screen.queryByText(/impairment/)).toBeNull();
  });

  it.each([
    ["Open", "مفتوحة"],
    ["Closed", "مغلقة"],
    ["In Progress", "قيد التنفيذ"],
  ] as const)("translates the status %s", (status, text) => {
    renderWithApp(<JobCard job={{ ...JOB, status }} />, { language: "ar" });
    expect(screen.getByText(text)).toBeTruthy();
  });
});

describe("PlaceCard", () => {
  it("describes the place and opens directions and calls", async () => {
    const openDirections = vi.spyOn(platform, "openDirections").mockImplementation(() => undefined);
    const call = vi.spyOn(platform, "call").mockImplementation(() => undefined);
    renderWithApp(<PlaceCard place={PLACE} />);
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Ramp", "Elevator"]);
    expect(screen.getByText("1.2 km away")).toBeTruthy();
    expect(screen.getByText("Clinics")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Directions to Center" }));
    await userEvent.click(screen.getByRole("button", { name: "Call Center" }));
    expect(openDirections).toHaveBeenCalledWith(PLACE);
    expect(call).toHaveBeenCalledWith("0790000000");
  });

  it("leaves out what is not known", () => {
    renderWithApp(
      <PlaceCard place={{ ...PLACE, phoneNumber: null, address: null, distanceMeters: undefined }} />,
    );
    expect(screen.queryByRole("button", { name: /Call/ })).toBeNull();
    expect(screen.queryByText("Address")).toBeNull();
    expect(screen.queryByText(/away/)).toBeNull();
  });
});

describe("DataTable", () => {
  const rows = [
    { id: 1, name: "Beta", salary: 900 },
    { id: 2, name: "Alpha", salary: 1200 },
    { id: 3, name: "Gamma", salary: 100 },
  ];
  const table = (
    <DataTable
      caption="Jobs"
      rows={rows}
      rowId={(row) => row.id}
      columns={[
        { id: "name", header: "Name", render: (row) => row.name, sortValue: (row) => row.name },
        { id: "salary", header: "Salary", render: (row) => row.salary, sortValue: (row) => row.salary },
        { id: "note", header: "Note", render: () => "-" },
      ]}
    />
  );
  const firstCells = () =>
    screen
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getAllByRole("cell")[0]?.lastChild?.textContent);

  it("has a caption and headers", async () => {
    renderWithApp(table);
    expect(screen.getByRole("table", { name: "Jobs" })).toBeTruthy();
    expect(screen.getAllByRole("columnheader")).toHaveLength(3);
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("sorts in both directions and announces it", async () => {
    renderWithApp(table);
    await userEvent.click(screen.getByRole("button", { name: "Salary" }));
    expect(firstCells()).toEqual(["Gamma", "Beta", "Alpha"]);
    expect(screen.getByRole("columnheader", { name: "Salary" }).getAttribute("aria-sort")).toBe("ascending");
    expect(screen.getByText("Sorted by Salary")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Salary" }));
    expect(firstCells()).toEqual(["Alpha", "Beta", "Gamma"]);
    expect(screen.getByRole("columnheader", { name: "Salary" }).getAttribute("aria-sort")).toBe("descending");
    await userEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(firstCells()).toEqual(["Alpha", "Beta", "Gamma"]);
    expect(screen.getByRole("columnheader", { name: "Salary" }).getAttribute("aria-sort")).toBe("none");
  });
});

describe("RefreshableList", () => {
  const pull = (distance: number) => {
    const list = screen.getByText("Items");
    fireEvent.touchStart(list, { touches: [{ clientY: 0 }] });
    fireEvent.touchMove(list, { touches: [{ clientY: distance }] });
    fireEvent.touchEnd(list);
  };
  const renderList = (isRefreshing = false) => {
    const onRefresh = vi.fn();
    renderWithApp(
      <RefreshableList isRefreshing={isRefreshing} onRefresh={onRefresh}>
        <p>Items</p>
      </RefreshableList>,
    );
    return onRefresh;
  };

  it("refreshes from the button", async () => {
    const onRefresh = renderList();
    await userEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(onRefresh).toHaveBeenCalledOnce();
  });

  it.each([
    [120, 1],
    [40, 0],
    [-120, 0],
  ])("a pull of %i refreshes %i times", (distance, times) => {
    const onRefresh = renderList();
    pull(distance);
    expect(onRefresh).toHaveBeenCalledTimes(times);
  });

  it("does not refresh twice at once", () => {
    const onRefresh = renderList(true);
    pull(120);
    expect(onRefresh).not.toHaveBeenCalled();
  });
});

describe("small components", () => {
  it.each(STATUS_TONES)("StatusPill %s always has text and an icon", (tone) => {
    const { container } = renderWithApp(<StatusPill tone={tone}>Text</StatusPill>);
    expect(screen.getByText("Text")).toBeTruthy();
    expect(container.querySelector("svg[aria-hidden]")).toBeTruthy();
  });

  it("Pagination moves and stops at the ends", async () => {
    const onChange = vi.fn();
    renderWithApp(<Pagination page={1} total={3} onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Previous page" }).hasAttribute("disabled")).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(onChange).toHaveBeenCalledWith(2);
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("Pagination is hidden with one page", () => {
    renderWithApp(<Pagination page={1} total={1} onChange={() => undefined} />);
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("Breadcrumbs mark the current page", async () => {
    renderWithApp(<Breadcrumbs crumbs={[{ label: "Jobs", to: "/jobs" }]} current="Tester" />);
    expect(screen.getByText("Tester").closest("[aria-current=page]")).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("EmptyState uses the given heading level", () => {
    renderWithApp(<EmptyState headingLevel={1} title="Nothing" text="Yet" />);
    expect(screen.getByRole("heading", { level: 1, name: "Nothing" })).toBeTruthy();
  });

  it("Skeleton announces loading once", () => {
    renderWithApp(<Skeleton lines={4} />);
    expect(screen.getAllByText("Loading")).toHaveLength(1);
  });
});

describe("formats", () => {
  it("uses the same digits in both languages", () => {
    expect(formatSalary(1200, "JOD", "en")).toBe("1,200 JOD");
    expect(formatSalary(750.5, "JOD", "ar")).toBe("750.5 دينار");
    expect(formatSalary(10, "EUR", "ar")).toBe("10 EUR");
    expect(formatDate("2026-11-20", "en")).toBe("20 Nov 2026");
    expect(formatDate("2026-11-20", "ar")).toContain("20");
  });

  it("switches from meters to kilometers", () => {
    expect(formatDistance(999, "en")).toBe("999 m");
    expect(formatDistance(1000, "en")).toBe("1 km");
  });
});
