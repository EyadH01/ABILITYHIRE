import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const TOKENS_FILE = fileURLToPath(new URL("../src/styles/tokens.css", import.meta.url));
const THEME_LAYERS = {
  light: [":root"],
  dark: [":root", '[data-theme="dark"]'],
  "light high contrast": [":root", '[data-contrast="more"]'],
  "dark high contrast": [
    ":root",
    '[data-theme="dark"]',
    '[data-contrast="more"]',
    '[data-theme="dark"][data-contrast="more"]',
  ],
};
const STATUS_TONES = ["success", "info", "warning", "danger", "neutral"];
const BACKGROUNDS = ["page", "surface", "surface-raised"];

export const PAIRS = [
  ...BACKGROUNDS.flatMap((background) =>
    ["text", "text-muted", "link", "border", "brand", ...STATUS_TONES].map((color) => [color, background]),
  ),
  ...STATUS_TONES.map((tone) => [tone, `${tone}-surface`]),
  ...STATUS_TONES.map((tone) => ["text", `${tone}-surface`]),
  ["on-brand", "brand"],
  ["on-brand", "brand-hover"],
  ["on-brand-panel", "brand-panel"],
  ["guide", "brand-panel"],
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
  const [red, green, blue] = [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrastRatio(first, second) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

export function readThemes() {
  const css = readFileSync(TOKENS_FILE, "utf8");
  return Object.fromEntries(
    Object.entries(THEME_LAYERS).map(([theme, layers]) => [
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
      minimum: theme.includes("high contrast") ? 7 : 4.5,
    })),
  );
}

export function contrastTable() {
  const rows = measureContrast();
  const themes = Object.keys(THEME_LAYERS);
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
  console.log(contrastTable());
}
