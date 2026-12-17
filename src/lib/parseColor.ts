export type ParsedColor = { hex: string; format: "HEX" | "RGB" | "HSL" | "HSV" };

const toHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((v) =>
    Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")
  ).join("").toUpperCase();

function hslToRgb(h: number, s: number, l: number) {
  h = ((h % 360) + 360) % 360 / 360; s /= 100; l /= 100;
  const k = (n: number) => (n + h * 12) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

function hsvToRgb(h: number, s: number, v: number) {
  h = ((h % 360) + 360) % 360; s /= 100; v /= 100;
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] :
    h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

export function parseColor(raw: string): ParsedColor | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;

  // HEX - with or without #, 3 / 6 / 8 chars
  const hexMatch = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/);
  if (hexMatch) {
    let h = hexMatch[1];
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    if (h.length === 8) h = h.slice(0, 6); // drop alpha
    return { hex: `#${h.toUpperCase()}`, format: "HEX" };
  }

  // RGB - rgb(18,18,26) / rgba(...) / bare 18,18,26 / 18 18 26
  const rgbMatch =
    s.match(/^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/) ||
    s.match(/^(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})$/);
  if (rgbMatch) {
    const [, r, g, b] = rgbMatch.map(Number);
    if ([r, g, b].every((v) => v <= 255))
      return { hex: toHex(r, g, b), format: "RGB" };
    return null;
  }

  // HSL - hsl(240,18%,9%) / hsla(...)
  const hslMatch = s.match(/^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%?[\s,]+([\d.]+)%?/);
  if (hslMatch) {
    const [r, g, b] = hslToRgb(+hslMatch[1], +hslMatch[2], +hslMatch[3]);
    return { hex: toHex(r, g, b), format: "HSL" };
  }

  // HSV / HSB - hsv(240,31%,10%)
  const hsvMatch = s.match(/^hs[svb]a?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%?[\s,]+([\d.]+)%?/);
  if (hsvMatch) {
    const [r, g, b] = hsvToRgb(+hsvMatch[1], +hsvMatch[2], +hsvMatch[3]);
    return { hex: toHex(r, g, b), format: "HSV" };
  }

  return null;
}