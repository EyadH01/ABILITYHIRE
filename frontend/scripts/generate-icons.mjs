import { mkdir, readFile } from "node:fs/promises";
import sharp from "sharp";

const favicon = await readFile("public/favicon.svg", "utf8");
const fullBleed = favicon.replace('rx="10"', 'rx="0"');
const maskable = fullBleed
  .replace('viewBox="0 0 48 48"', 'viewBox="-8 -8 64 64"')
  .replace('<rect width="48" height="48"', '<rect x="-8" y="-8" width="64" height="64"');
const ICONS = [
  ["icon-192", favicon, 192],
  ["icon-512", favicon, 512],
  ["icon-maskable-512", maskable, 512],
  ["apple-touch-icon", fullBleed, 180],
  ["app-store-1024", fullBleed, 1024],
];

await mkdir("public/icons", { recursive: true });
for (const [name, svg, size] of ICONS) {
  await sharp(Buffer.from(svg), { density: 600 }).resize(size, size).png().toFile(`public/icons/${name}.png`);
}
