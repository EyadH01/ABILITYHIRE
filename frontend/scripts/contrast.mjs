import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { COLOR_VISION_TYPES, differenceAsSeenWith, linearChannels } from "./colorVision.mjs";

const TOKENS_FILE = fileURLToPath(new URL("../src/styles/tokens.css", import.meta.url));
const DARK = '[data-theme="dark"]';
const CALM = '[data-theme="calm"]';
const HIGH_CONTRAST = '[data-contrast="more"]';

export const THEMES = {
  light: { layers: [":root"], minimumContrast: 4.5, maximumChroma: 0.02 },
  dark: { layers: [":root", DARK], minimumContrast: 4.5, maximumChroma: 0.02 },
  calm: { layers: [":root", CALM], minimumContrast: 4.5, maximumChroma: 0.01 },
  "light high contrast": { layers: [":root", HIGH_CONTRAST], minimumContrast: 7 },
  "dark high contrast": {
    layers: [":root", DARK, HIGH_CONTRAST, `${DARK}${HIGH_CONTRAST}`],
    minimumContrast: 7,
  },
  "calm high contrast": { layers: [":root", CALM, HIGH_CONTRAST], minimumContrast: 7 },
};

export const BACKGROUNDS = ["page", "surface", "surface-raised", "band"];
export const MINIMUM_COLOR_DIFFERENCE = 12;
const MINIMUM_MARKER_CONTRAST = 3;
const STATUS_TONES = ["success", "info", "warning", "danger", "neutral"];

const CATEGORY_COLORS = [
  "hospitals",
  "clinics",
  "rehabilitation",
  "restaurants",
  "hotels",
  "shops",
  "street",
].map((category) => `category-${category}`);

const PAIRS = [
  ...["page", "surface", "surface-raised"].flatMap((background) =>
    ["text", "text-muted", "link", "border", "brand", "heading", ...STATUS_TONES].map((color) => [
      color,
      background,
    ]),
  ),
  ...STATUS_TONES.map((tone) => [tone, `${tone}-surface`]),
  ...STATUS_TONES.map((tone) => ["text", `${tone}-surface`]),
  ["on-brand", "brand"],
  ["on-brand", "brand-hover"],
  ["on-band", "band"],
  ["heading-on-band", "band"],
  ["band-action", "band"],
  ["on-band-action", "band-action"],
  ["on-logo", "logo"],
  ["on-guide", "guide"],
  ["on-danger", "danger"],
  ["focus-outer", "page"],
  ["focus-outer", "surface"],
  ["focus-outer", "focus-inner"],
];

function readLayer(css, selector) {
  const escaped = selector.replace(/[[\]"=:]/g, "\\$&");
  const block = css.match(new RegExp(`(?:^|\\n)${escaped} \\{([^}]*)\\}`))[1];
  return Object.fromEntries([...block.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
}

function luminance(hex) {
  const [red, green, blue] = linearChannels(hex);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrastRatio(first, second) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

export function chroma(hex) {
  const [red, green, blue] = linearChannels(hex);
  const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  const greenToRed = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short;
  const blueToYellow = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short;
  return Math.hypot(greenToRed, blueToYellow);
}

export function readThemes() {
  const css = readFileSync(TOKENS_FILE, "utf8");
  return Object.fromEntries(
    Object.entries(THEMES).map(([theme, { layers }]) => [
      theme,
      Object.assign({}, ...layers.map((selector) => readLayer(css, selector))),
    ]),
  );
}

export function measureContrast() {
  return Object.entries(readThemes()).flatMap(([theme, tokens]) =>
    PAIRS.map(([color, background]) => ({
      theme,
      color,
      background,
      ratio: contrastRatio(tokens[color], tokens[background]),
      minimum: THEMES[theme].minimumContrast,
    })),
  );
}

export function measureBackgroundChroma() {
  return Object.entries(readThemes())
    .filter(([theme]) => THEMES[theme].maximumChroma !== undefined)
    .flatMap(([theme, tokens]) =>
      BACKGROUNDS.map((background) => ({
        theme,
        background,
        chroma: chroma(tokens[background]),
        maximum: THEMES[theme].maximumChroma,
      })),
    );
}

export function measureMarkerContrast() {
  return Object.entries(readThemes()).flatMap(([theme, tokens]) =>
    CATEGORY_COLORS.flatMap((color) =>
      ["page", "surface", "surface-raised", "on-category"].map((background) => ({
        theme,
        color,
        background,
        ratio: contrastRatio(tokens[color], tokens[background]),
        minimum: MINIMUM_MARKER_CONTRAST,
      })),
    ),
  );
}

export function measureColorDifferences() {
  return Object.entries(readThemes()).flatMap(([theme, tokens]) =>
    [CATEGORY_COLORS, STATUS_TONES].flatMap((colors) =>
      colors.flatMap((first, index) =>
        colors.slice(index + 1).flatMap((second) =>
          Object.keys(COLOR_VISION_TYPES).map((vision) => ({
            theme,
            first,
            second,
            vision,
            difference: differenceAsSeenWith(tokens[first], tokens[second], vision),
          })),
        ),
      ),
    ),
  );
}

function categoricalTable() {
  const themes = readThemes();
  const names = Object.keys(themes).filter((name) => name !== "calm high contrast");
  return [
    `| Color | ${names.join(" | ")} |`,
    `|---|${"---|".repeat(names.length)}`,
    ...[...CATEGORY_COLORS, ...STATUS_TONES].map(
      (color) => `| \`${color}\` | ${names.map((name) => themes[name][color]).join(" | ")} |`,
    ),
  ].join("\n");
}

function smallestDifferenceTable() {
  const differences = measureColorDifferences();
  const visions = Object.keys(COLOR_VISION_TYPES);
  const smallest = (theme, vision) =>
    Math.min(
      ...differences
        .filter((row) => row.theme === theme && row.vision === vision)
        .map((row) => row.difference),
    ).toFixed(1);
  return [
    `| Theme | ${visions.join(" | ")} |`,
    `|---|${"---|".repeat(visions.length)}`,
    ...Object.keys(THEMES).map(
      (theme) => `| ${theme} | ${visions.map((v) => smallest(theme, v)).join(" | ")} |`,
    ),
  ].join("\n");
}

function contrastTable() {
  const rows = measureContrast();
  const themes = Object.keys(THEMES);
  const line = ([color, background]) => {
    const ratios = themes.map((theme) =>
      rows
        .find((row) => row.theme === theme && row.color === color && row.background === background)
        .ratio.toFixed(1),
    );
    return `| \`${color}\` on \`${background}\` | ${ratios.join(" | ")} |`;
  };
  return [
    `| Pair | ${themes.join(" | ")} |`,
    `|---|${"---|".repeat(themes.length)}`,
    ...PAIRS.map(line),
  ].join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log([categoricalTable(), smallestDifferenceTable(), contrastTable()].join("\n\n"));
}
