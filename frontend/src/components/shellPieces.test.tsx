import { screen } from "@testing-library/react";
import { Users } from "lucide-react";
import { describe, expect, it } from "vitest";
import { APPLICATION_STATUSES, canWithdraw } from "../applications/applicationStatus";
import { ApplicationStatusPill } from "../applications/ApplicationStatusPill";
import { PageHeader } from "../layout/PageHeader";
import { accessibilityProblems, renderWithApp } from "../test/renderWithApp";
import { Card } from "./Card";
import { Section } from "./Section";
import { StatTiles } from "./StatTiles";

describe("shell pieces", () => {
  it("PageHeader sets the title, the heading and the breadcrumbs", async () => {
    renderWithApp(
      <PageHeader
        title="Edit job"
        description="Change the details"
        breadcrumbs={[{ label: "My jobs", to: "/my-jobs" }]}
        actions={<button type="button">Close job</button>}
      />,
    );
    expect(document.title).toBe("Edit job - AbilityHire");
    expect(screen.getByRole("heading", { level: 1, name: "Edit job" }).tabIndex).toBe(-1);
    expect(screen.getByRole("link", { name: "My jobs" })).toBeTruthy();
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("StatTiles are links that say the value", async () => {
    renderWithApp(<StatTiles tiles={[{ label: "Applicants", value: 7, to: "/applicants", icon: Users }]} />);
    expect(screen.getByRole("link", { name: "Applicants 7" }).getAttribute("href")).toBe("/applicants");
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("Section is a named region and Card shows its content", () => {
    renderWithApp(
      <Section title="Recent" action={<a href="/x">All</a>}>
        <Card>Content</Card>
      </Section>,
    );
    expect(screen.getByRole("region", { name: "Recent" }).textContent).toContain("Content");
  });

  it.each(APPLICATION_STATUSES)("the status %s has text and an icon in both languages", (status) => {
    for (const language of ["en", "ar"] as const) {
      const { container, unmount } = renderWithApp(<ApplicationStatusPill status={status} />, { language });
      expect(container.querySelector("svg")).toBeTruthy();
      expect(container.textContent?.trim()).not.toContain("applicationStatus");
      unmount();
    }
  });

  it("only open applications can be withdrawn", () => {
    expect(APPLICATION_STATUSES.filter(canWithdraw)).toEqual([
      "submitted",
      "viewed",
      "shortlisted",
      "interview",
    ]);
  });
});
