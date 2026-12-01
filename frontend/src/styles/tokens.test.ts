// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  chroma,
  contrastRatio,
  measureBackgroundChroma,
  measureContrast,
  readThemes,
} from "../../scripts/contrast.mjs";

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
    expect(chroma(REJECTED_HERO_BACKGROUND)).toBeGreaterThan(0.02 * 4);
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
