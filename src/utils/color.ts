export type colorType = "hex" | "rgb" | "hsl" | "hsv";

export function toHex(type: colorType, value: string): string | null {
  const v = value.trim();
  if (!v) return null;

  if (type === "hex") {
    if (!/^#[0-9A-Fa-f]{6}$/.test(v)) return null;
    return v.toUpperCase();
  }

  if (type === "rgb") {
    const parts = v.split(",").map((s) => Number(s.trim()));
    if (parts.length !== 3 || parts.some((n) => isNaN(n) || n < 0 || n > 255))
      return null;
    const [r, g, b] = parts;
    return (
      "#" +
      [r, g, b]
        .map((n) => Math.round(n).toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase()
    );
  }

  if (type === "hsl") {
    // "200,58%,13%" — h 0-360, s/l 0-100%
    const m = v.match(/^(\d{1,3}),\s*(\d{1,3})%,\s*(\d{1,3})%$/);
    if (!m) return null;
    const h = Number(m[1]),
      s = Number(m[2]),
      l = Number(m[3]);
    if (h > 360 || s > 100 || l > 100) return null;
    return hslToHex(h, s / 100, l / 100);
  }

  if (type === "hsv") {
    // "200,58%,13%" same format as hsl
    const m = v.match(/^(\d{1,3}),\s*(\d{1,3})%,\s*(\d{1,3})%$/);
    if (!m) return null;
    const h = Number(m[1]),
      s = Number(m[2]),
      vv = Number(m[3]);
    if (h > 360 || s > 100 || vv > 100) return null;
    return hsvToHex(h, s / 100, vv / 100);
  }

  return null;
}

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return (
    "#" +
    [r, g, b]
      .map((n) =>
        Math.round((n + m) * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
      .toUpperCase()
  );
}

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return (
    "#" +
    [r, g, b]
      .map((n) =>
        Math.round((n + m) * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
      .toUpperCase()
  );
}

export function placeHolder(type: colorType) {
  if (type === "hex") return "#FF00AA";
  if (type === "rgb") return "255,0,170";
  if (type === "hsl") return "200,58%,13%";
  return "200,58%,13%";
}
