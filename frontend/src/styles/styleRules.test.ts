// @vitest-environment node
import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SOURCES = globSync("src/**/*.{tsx,ts,css}").filter((file) => !/\.test\.|tokens\.css/.test(file));
const CLASS_BOUNDARY = "(?<=[\\s\"'`:!-]|^)";

const RULES = [
  ["raw colors", /#[0-9a-f]{3,8}\b(?![-\w])|\b(rgb|hsl|oklch)a?\(/i],
  ["pixels", /\d(?:\.\d+)?px\b/],
  [
    "physical spacing and alignment",
    new RegExp(
      `${CLASS_BOUNDARY}(?:m[lr]|p[lr]|border-[lr]|rounded-[lr]|left|right|text-left|text-right)-?(?:\\d|\\[|auto)`,
    ),
  ],
  ["physical CSS properties", /(?:margin|padding|border)-(?:left|right)\s*:|(?:^|\s)(?:left|right)\s*:/m],
  ["browser dialogs", /\b(?:window\.)?(?:alert|confirm|prompt)\(/],
] as const;

describe("style rules", () => {
  it.each(RULES)("no %s", (_, pattern) => {
    const broken = SOURCES.filter((file) => pattern.test(readFileSync(file, "utf8")));
    expect(broken).toEqual([]);
  });

  it("checks real files", () => {
    expect(SOURCES.length).toBeGreaterThan(30);
  });
});
