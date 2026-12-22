export type ExportPalette = { name: string; color: string[] };
const rgb = (h: string) =>
  [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const NL = "\n";

const text: Record<string, (p: ExportPalette) => string> = {
  css: (p) =>
    ":root {" +
    NL +
    p.color
      .map((c, i) => "  --" + slug(p.name) + "-" + (i + 1) + ": " + c + ";")
      .join(NL) +
    NL +
    "}",

  json: (p) => JSON.stringify({ name: p.name, colors: p.color }, null, 2),

  txt: (p) => p.name + NL + p.color.join(NL),

  xml: (p) =>
    '<?xml version="1.0" encoding="UTF-8"?>' +
    NL +
    '<palette name="' +
    p.name +
    '">' +
    NL +
    p.color.map((c) => '  <color hex="' + c + '"/>').join(NL) +
    NL +
    "</palette>",

  csv: (p) =>
    "name,hex,r,g,b" +
    NL +
    p.color
      .map((c, i) => "color-" + (i + 1) + "," + c + "," + rgb(c).join(","))
      .join(NL),

  yaml: (p) =>
    "name: " +
    p.name +
    NL +
    "colors:" +
    NL +
    p.color.map((c) => '  - "' + c + '"').join(NL),

  toml: (p) =>
    'name = "' +
    p.name +
    '"' +
    NL +
    "colors = [" +
    p.color.map((c) => '"' + c + '"').join(", ") +
    "]",

  gpl: (p) =>
    "GIMP Palette" +
    NL +
    "Name: " +
    p.name +
    NL +
    "Columns: " +
    p.color.length +
    NL +
    "#" +
    NL +
    p.color.map((c, i) => rgb(c).join(" ") + " color-" + (i + 1)).join(NL),

  svg: (p) => {
    const rects = p.color
      .map(
        (c, i) =>
          '<rect x="' +
          i * 100 +
          '" width="100" height="100" fill="' +
          c +
          '"/>',
      )
      .join("");
    const open =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      p.color.length * 100 +
      '" height="100">';
    return open + rects + "</svg>";
  },
};

function aco(p: ExportPalette) {
  // Photoshop swatches v1
  const b = new DataView(new ArrayBuffer(4 + p.color.length * 10));
  b.setUint16(0, 1);
  b.setUint16(2, p.color.length);
  p.color.forEach((c, i) => {
    const o = 4 + i * 10,
      [r, g, bl] = rgb(c);
    b.setUint16(o, 0);
    b.setUint16(o + 2, r * 257);
    b.setUint16(o + 4, g * 257);
    b.setUint16(o + 6, bl * 257);
  });
  return b.buffer;
}

function act(p: ExportPalette) {
  const b = new Uint8Array(772);
  p.color.forEach((c, i) => b.set(rgb(c), i * 3));
  b[768] = p.color.length >> 8;
  b[769] = p.color.length & 255;
  b[770] = 255;
  b[771] = 255;

  return b.buffer;
}

function ase(p: ExportPalette) {
  // Adobe Swatch Exchange
  const chunks: number[] = [];
  const u16 = (n: number) => chunks.push(n >> 8, n & 255);
  const u32 = (n: number) =>
    chunks.push(n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255);
  const f32 = (n: number) => {
    const d = new DataView(new ArrayBuffer(4));
    d.setFloat32(0, n);
    chunks.push(...new Uint8Array(d.buffer));
  };
  chunks.push(0x41, 0x53, 0x45, 0x46);
  u16(1);
  u16(0);
  u32(p.color.length);
  p.color.forEach((c, i) => {
    const name = `color-${i + 1}`;
    u16(1);
    u32(2 + (name.length + 1) * 2 + 4 + 12 + 2);
    u16(name.length + 1);
    [...name].forEach((ch) => u16(ch.charCodeAt(0)));
    u16(0);
    chunks.push(0x52, 0x47, 0x42, 0x20);
    rgb(c).forEach((n) => f32(n / 255));
    u16(2);
  });
  return new Uint8Array(chunks).buffer;
}

export const formats = [
  "css",
  "json",
  "txt",
  "xml",
  "csv",
  "yaml",
  "toml",
  "gpl",
  "svg",
  "aco",
  "ase",
  "act",
] as const;
export type Format = (typeof formats)[number];
export const preview = (p: ExportPalette, f: Format) => text[f]?.(p) ?? null;

export function download(p: ExportPalette, f: Format) {
  const data =
    f === "aco"
      ? aco(p)
      : f === "ase"
        ? ase(p)
        : f === "act"
          ? act(p)
          : text[f](p);
  const url = URL.createObjectURL(
    new Blob([data as BlobPart], { type: "application/octet-stream" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `${slug(p.name)}.${f}`;
  a.click();
  URL.revokeObjectURL(url);
}
