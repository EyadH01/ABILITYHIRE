// @vitest-environment node
import { describe, expect, it } from "vitest";
import { contrastRatio, measureContrast } from "../../scripts/contrast.mjs";

describe("color tokens", () => {
  it.each(measureContrast())("$theme: $color on $background reaches $minimum:1", ({ ratio, minimum }) => {
    expect(ratio).toBeGreaterThanOrEqual(minimum);
  });

  it("measures the known extremes", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrastRatio("#123456", "#123456")).toBeCloseTo(1);
  });
});
