import { COLOR_VISION_MATRICES } from "../src/accessibility/colorVisionMatrices.mjs";

export const COLOR_VISION_TYPES = {
  "full color vision": [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  ...COLOR_VISION_MATRICES,
};

const D65_WHITE = [0.95047, 1, 1.08883];

export function linearChannels(hex) {
  return [1, 3, 5]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
}

function multiply(matrix, vector) {
  return matrix.map((row) => row.reduce((sum, value, index) => sum + value * vector[index], 0));
}

function labFromLinear([red, green, blue]) {
  const xyz = [
    0.4124564 * red + 0.3575761 * green + 0.1804375 * blue,
    0.2126729 * red + 0.7151522 * green + 0.072175 * blue,
    0.0193339 * red + 0.119192 * green + 0.9503041 * blue,
  ];
  const [x, y, z] = xyz
    .map((value, index) => value / D65_WHITE[index])
    .map((value) => (value > 216 / 24389 ? Math.cbrt(value) : ((24389 / 27) * value + 16) / 116));
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export function labAsSeenWith(hex, visionType) {
  const seen = multiply(COLOR_VISION_TYPES[visionType], linearChannels(hex));
  return labFromLinear(seen.map((value) => Math.min(1, Math.max(0, value))));
}

const radians = (degrees) => (degrees * Math.PI) / 180;

function hueAngle(a, b) {
  if (a === 0 && b === 0) return 0;
  const angle = (Math.atan2(b, a) * 180) / Math.PI;
  return angle < 0 ? angle + 360 : angle;
}

export function deltaE2000([l1, a1, b1], [l2, a2, b2]) {
  const meanChroma7 = ((Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2) ** 7;
  const g = 0.5 * (1 - Math.sqrt(meanChroma7 / (meanChroma7 + 25 ** 7)));
  const [ap1, ap2] = [a1 * (1 + g), a2 * (1 + g)];
  const [c1, c2] = [Math.hypot(ap1, b1), Math.hypot(ap2, b2)];
  const [h1, h2] = [hueAngle(ap1, b1), hueAngle(ap2, b2)];
  const isGrey = c1 * c2 === 0;

  let hueDifference = isGrey ? 0 : h2 - h1;
  if (hueDifference > 180) hueDifference -= 360;
  if (hueDifference < -180) hueDifference += 360;

  let meanHue = h1 + h2;
  if (!isGrey) {
    if (Math.abs(h1 - h2) > 180) meanHue += meanHue < 360 ? 360 : -360;
    meanHue /= 2;
  }

  const meanL = (l1 + l2) / 2;
  const meanC = (c1 + c2) / 2;
  const t =
    1 -
    0.17 * Math.cos(radians(meanHue - 30)) +
    0.24 * Math.cos(radians(2 * meanHue)) +
    0.32 * Math.cos(radians(3 * meanHue + 6)) -
    0.2 * Math.cos(radians(4 * meanHue - 63));
  const lightnessScale = 1 + (0.015 * (meanL - 50) ** 2) / Math.sqrt(20 + (meanL - 50) ** 2);
  const chromaScale = 1 + 0.045 * meanC;
  const hueScale = 1 + 0.015 * meanC * t;
  const rotation =
    -2 *
    Math.sqrt(meanC ** 7 / (meanC ** 7 + 25 ** 7)) *
    Math.sin(radians(60 * Math.exp(-(((meanHue - 275) / 25) ** 2))));
  const lightness = (l2 - l1) / lightnessScale;
  const chroma = (c2 - c1) / chromaScale;
  const hue = (2 * Math.sqrt(c1 * c2) * Math.sin(radians(hueDifference / 2))) / hueScale;
  return Math.sqrt(lightness ** 2 + chroma ** 2 + hue ** 2 + rotation * chroma * hue);
}

export function differenceAsSeenWith(first, second, visionType) {
  return deltaE2000(labAsSeenWith(first, visionType), labAsSeenWith(second, visionType));
}
