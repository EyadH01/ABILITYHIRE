// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  chroma,
  contrastRatio,
  measureBackgroundChroma,
  measureColorDifferences,
  measureContrast,
  measureMarkerContrast,
  MINIMUM_COLOR_DIFFERENCE,
  readThemes,
} from "../../scripts/contrast.mjs";
import { deltaE2000, differenceAsSeenWith } from "../../scripts/colorVision.mjs";

type Lab = [number, number, number];

const REJECTED_HERO_BACKGROUND = "#35124e";
const PURE_COLORS = ["#000000", "#ffffff"];

describe("text and control contrast", () => {
  it.each(measureContrast())("$theme: $color on $background reaches $minimum:1", ({ ratio, minimum }) => {
    expect(ratio).toBeGreaterThanOrEqual(minimum);
  });

  it("measures the known extremes", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrastRatio("#123456", "#123456")).toBeCloseTo(1);
  });
});

describe("calm backgrounds", () => {
  it.each(measureBackgroundChroma())(
    "$theme: $background stays below a chroma of $maximum",
    ({ chroma: measured, maximum }) => {
      expect(measured).toBeLessThanOrEqual(maximum);
    },
  );

  it("would reject the purple background used before", () => {
    expect(chroma(REJECTED_HERO_BACKGROUND)).toBeGreaterThan(0.008 * 10);
  });

  it("measures grey as colorless and pure blue as the most colorful", () => {
    expect(chroma("#808080")).toBeCloseTo(0, 3);
    expect(chroma("#0000ff")).toBeCloseTo(0.313, 2);
  });

  it("uses no pure black or white for the dark and calm pages and their text", () => {
    const { dark, calm } = readThemes();
    for (const tokens of [dark, calm]) {
      for (const name of ["page", "surface", "surface-raised", "band", "text"]) {
        expect(PURE_COLORS).not.toContain(tokens?.[name]);
      }
    }
  });
});

describe("categorical colors", () => {
  it.each(measureMarkerContrast())("$theme: $color stands out from $background", ({ ratio, minimum }) => {
    expect(ratio).toBeGreaterThanOrEqual(minimum);
  });

  it("stay distinct with every type of color vision", () => {
    const tooSimilar = measureColorDifferences()
      .filter(({ difference }) => difference < MINIMUM_COLOR_DIFFERENCE)
      .map(({ theme, first, second, vision, difference }) =>
        [theme, vision, first, second, difference.toFixed(1)].join(" "),
      );
    expect(tooSimilar).toEqual([]);
  });

  it("compares every pair in every theme", () => {
    const categoryPairs = (7 * 6) / 2;
    const statusPairs = (5 * 4) / 2;
    expect(measureColorDifferences()).toHaveLength((categoryPairs + statusPairs) * 4 * 6);
  });
});

describe("color difference", () => {
  it.each([
    [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
    [[50, 3.1571, -77.2803], [50, 0, -82.7485], 2.8615],
    [[50, 2.5, 0], [73, 25, -18], 27.1492],
    [[50, 2.5, 0], [50, 0, -2.5], 4.3065],
    [[2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 0.9082],
    [[50, 0, 0], [50, 0, 0], 0],
  ] as [Lab, Lab, number][])("matches the published value for %j and %j", (first, second, expected) => {
    expect(deltaE2000(first, second)).toBeCloseTo(expected, 4);
  });

  it("finds red and green similar with protanopia only", () => {
    const red = "#a35c4d";
    const green = "#6f7a3d";
    expect(differenceAsSeenWith(red, green, "protanopia")).toBeLessThan(
      differenceAsSeenWith(red, green, "full color vision") / 2,
    );
  });
});
