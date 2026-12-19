export type Lab = [number, number, number];
export type ParsedColor = { hex: string; format: "HEX" | "RGB" | "HSL" | "HSV" };
export type colorType = "hex" | "rgb" | "hsl" | "hsv";

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));
const normHue = (h: number) => ((h % 360) + 360) % 360;

// ---------- basic ----------
export function hexToRgb(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function rgbToHex(r: number, g: number, b: number): string {
  return "#" + [r, g, b].map((v) =>
    Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0"),
  ).join("").toUpperCase();
}

// ---------- OKLab ----------
export function hexToOklab(hex: string): Lab {
  const { r: R, g: G, b: B } = hexToRgb(hex);
  const lin = (v: number) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const r = lin(R), g = lin(G), b = lin(B);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

export function okLabToHex([L, a, B]: Lab): string {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * B, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * B, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * B, 3);
  const enc = (v: number) => {
    v = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
    return Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, "0");
  };
  return ("#" +
    enc(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s) +
    enc(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s) +
    enc(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
  ).toUpperCase();
}

export function mixOklab(base: Lab, target: Lab, amount: number): string {
  return okLabToHex([
    base[0] + (target[0] - base[0]) * amount,
    base[1] + (target[1] - base[1]) * amount,
    base[2] + (target[2] - base[2]) * amount,
  ]);
}

export function rotateHue(base: Lab, degrees: number): string {
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.cos(rad), sin = Math.sin(rad);
  return okLabToHex([base[0], base[1] * cos - base[2] * sin, base[1] * sin + base[2] * cos]);
}

export function equidistant(base: Lab, hex: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) =>
    i === 0 ? hex.toUpperCase() : rotateHue(base, (360 / count) * i));
}

// ---------- CIE Lab ----------
export function toLab(r: number, g: number, b: number) {
  const f = (v: number) => {
    v /= 255;
    v = v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92;
    return v * 100;
  };
  const [R, G, B] = [f(r), f(g), f(b)];
  let X = R * 0.4124 + G * 0.3576 + B * 0.1805;
  let Y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  let Z = R * 0.0193 + G * 0.1192 + B * 0.9505;
  [X, Y, Z] = [X / 95.047, Y / 100, Z / 108.883];
  const g2 = (v: number) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  const [x, y, z] = [g2(X), g2(Y), g2(Z)];
  return { L: +(116 * y - 16).toFixed(1), a: +(500 * (x - y)).toFixed(1), b: +(200 * (y - z)).toFixed(1) };
}

// ---------- HSL / HSV (s, l, v always 0-100) ----------
function hueOf(r: number, g: number, b: number) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = normHue(h * 60);
  }
  return { h, max, min, d };
}

export function toHslHsv(r: number, g: number, b: number) {
  r /= 255; g /= 255; b /= 255;
  const { h, max, min, d } = hueOf(r, g, b);
  const l = (max + min) / 2;
  const hslS = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const hsvS = max ? d / max : 0;
  return {
    hsl: `${Math.round(h)}°, ${Math.round(hslS * 100)}%, ${Math.round(l * 100)}%`,
    hsv: `${Math.round(h)}°, ${Math.round(hsvS * 100)}%, ${Math.round(max * 100)}%`,
    hue: h,
  };
}

export function hexToHsv(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  const { h, max, d } = hueOf(r / 255, g / 255, b / 255);
  return { h, s: max ? (d / max) * 100 : 0, v: max * 100 };
}

export function hexToHsl(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  const { h, max, min, d } = hueOf(r / 255, g / 255, b / 255);
  const l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  return { h, s: s * 100, l: l * 100 };
}

export function hsvToHex(h: number, s: number, v: number): string {
  h = normHue(h); s = clamp(s, 0, 100) / 100; v = clamp(v, 0, 100) / 100;
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] :
    h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

export function hslToHex(h: number, s: number, l: number): string {
  h = normHue(h); s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) =>
    l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex(f(0) * 255, f(8) * 255, f(4) * 255);
}

export function wavelengthFromHue(h: number): number | null {
  const pts: [number, number][] = [
    [0, 650], [30, 600], [60, 570], [90, 550], [120, 530], [150, 510],
    [180, 490], [210, 475], [240, 460], [270, 430], [300, 400],
  ];
  if (h > 300) return null;
  for (let i = 0; i < pts.length - 1; i++) {
    const [h1, w1] = pts[i], [h2, w2] = pts[i + 1];
    if (h >= h1 && h <= h2) return Math.round(w1 + ((w2 - w1) * (h - h1)) / (h2 - h1));
  }
  return 650;
}

// ---------- parsing user input ----------
export function parseColor(raw: string): ParsedColor | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;

  const hexMatch = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/);
  if (hexMatch) {
    let h = hexMatch[1];
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    if (h.length === 8) h = h.slice(0, 6);
    return { hex: `#${h.toUpperCase()}`, format: "HEX" };
  }

  const rgbMatch =
    s.match(/^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/) ||
    s.match(/^(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})$/);
  if (rgbMatch) {
    const [, r, g, b] = rgbMatch.map(Number);
    return [r, g, b].every((v) => v <= 255)
      ? { hex: rgbToHex(r, g, b), format: "RGB" }
      : null;
  }

  const hslMatch = s.match(/^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%?[\s,]+([\d.]+)%?/);
  if (hslMatch)
    return { hex: hslToHex(+hslMatch[1], +hslMatch[2], +hslMatch[3]), format: "HSL" };

  const hsvMatch = s.match(/^hs[svb]a?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%?[\s,]+([\d.]+)%?/);
  if (hsvMatch)
    return { hex: hsvToHex(+hsvMatch[1], +hsvMatch[2], +hsvMatch[3]), format: "HSV" };

  return null;
}

// typed-input variant, kept for format-switcher UI
export function toHex(type: colorType, value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (type === "hex") return /^#[0-9A-Fa-f]{6}$/.test(v) ? v.toUpperCase() : null;
  if (type === "rgb") {
    const p = v.split(",").map((s) => Number(s.trim()));
    return p.length === 3 && p.every((n) => !isNaN(n) && n >= 0 && n <= 255)
      ? rgbToHex(p[0], p[1], p[2]) : null;
  }
  const m = v.match(/^(\d{1,3}),\s*(\d{1,3})%,\s*(\d{1,3})%$/);
  if (!m) return null;
  const [h, s, l] = [+m[1], +m[2], +m[3]];
  if (h > 360 || s > 100 || l > 100) return null;
  return type === "hsl" ? hslToHex(h, s, l) : hsvToHex(h, s, l); // percent, no /100
}

export function placeHolder(type: colorType) {
  if (type === "hex") return "#FF00AA";
  if (type === "rgb") return "255,0,170";
  return "200,58%,13%";
}

// ---------- luminance / brightness ----------
export function luminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const lum = (v: number) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(b);
}

export function isBrightColor(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.65;
}

export function toCmyk(r: number, g: number, b: number): string {
  const k = 1 - Math.max(r, g, b) / 255;
  if (k === 1) return "0%, 0%, 0%, 100%";
  const f = (v: number) => Math.round(((1 - v / 255 - k) / (1 - k)) * 100);
  return `${f(r)}%, ${f(g)}%, ${f(b)}%, ${Math.round(k * 100)}%`;
}

// ---------- harmonies / scales ----------
export function colorScales(hex: string): Record<string, string[]> {
  const base = hexToOklab(hex);
  const self = hex.toUpperCase();
  const steps = [0.85, 0.7, 0.55, 0.4, 0.25, 0.1];
  return {
    tones: steps.map((a) => mixOklab(base, [base[0], 0, 0], a)),
    tints: steps.map((a) => mixOklab(base, [1, 0, 0], a)),
    shades: [...steps].reverse().map((a) => mixOklab(base, [0, 0, 0], a)),
    complementary: [self, rotateHue(base, 180)],
    "split-complementary": [self, rotateHue(base, 150), rotateHue(base, 210)],
    triadic: equidistant(base, hex, 3),
    analogous: [rotateHue(base, -30), self, rotateHue(base, 30)],
    tetradic: [self, rotateHue(base, 60), rotateHue(base, 180), rotateHue(base, 240)],
    hexodic: equidistant(base, hex, 6),
    "accented analogous": [rotateHue(base, -30), self, rotateHue(base, 30), rotateHue(base, 180)],
    square: equidistant(base, hex, 4),
    discordant: [self, rotateHue(base, 30), rotateHue(base, 180), rotateHue(base, 210)],
    pentadic: equidistant(base, hex, 5),
    septadic: equidistant(base, hex, 7),
    octadic: equidistant(base, hex, 8),
  };
}