import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { i18n } from "../i18n/i18n";
import { accessibilityProblems, renderWithApp } from "../test/renderWithApp";
import { MARKER_SHAPES, PLACE_CATEGORIES, PLACE_CATEGORY_IDS } from "./placeCategories";
import { PlaceLegend } from "./PlaceLegend";
import { PlaceMarker } from "./PlaceMarker";

describe("place categories", () => {
  it.each(PLACE_CATEGORY_IDS)(
    "%s has an icon, a shape, a color and a label in both languages",
    (category) => {
      const { icon, shape, fill, label } = PLACE_CATEGORIES[category];
      expect(icon).toBeTruthy();
      expect(MARKER_SHAPES[shape]).toBeTruthy();
      expect(fill).toMatch(/^fill-category-/);
      for (const language of ["en", "ar"]) {
        expect(i18n.exists(label, { lng: language, fallbackLng: false })).toBe(true);
      }
    },
  );

  it.each(["icon", "shape", "fill", "label"] as const)("no two categories share their %s", (property) => {
    const values = PLACE_CATEGORY_IDS.map((category) => PLACE_CATEGORIES[category][property]);
    expect(new Set(values).size).toBe(values.length);
  });

  it("shows every category in the legend with a marker and text", async () => {
    renderWithApp(<PlaceLegend />);
    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(
      PLACE_CATEGORY_IDS.map((category) => i18n.t(PLACE_CATEGORIES[category].label)),
    );
    expect(items.every((item) => item.querySelector("svg path"))).toBe(true);
    expect(await accessibilityProblems()).toEqual([]);
  });

  it("shows selection with size and outline, not with color", () => {
    const { container } = renderWithApp(<PlaceMarker category="hotels" />);
    const usual = container.querySelector("svg")?.outerHTML ?? "";
    renderWithApp(<PlaceMarker category="hotels" isSelected />);
    const selected = [...document.querySelectorAll("svg[viewBox='-4 -4 48 48']")].at(-1)?.outerHTML ?? "";
    expect(selected).toContain("scale-130");
    expect(selected).toContain('stroke-width="9"');
    expect(usual).toContain('stroke-width="6"');
    expect(selected).toContain("fill-category-hotels");
  });
});
