const toHex = (r: number, g: number, b: number) =>
  "#" +
  [r, g, b]
    .map((v) =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")
    .toUpperCase();

const dedupe = (colors: string[]) => [...new Set(colors)];

/* ---------- text formats: css json xml yaml toml txt csv svg ---------- */
function parseText(text: string): string[] {
  const colors: string[] = [];

  // #RGB #RRGGBB #RRGGBBAA
  for (const m of text.matchAll(
    /#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g,
  )) {
    let h = m[1];
    if (h.length === 3)
      h = h
        .split("")
        .map((c) => c + c)
        .join("");
    if (h.length === 8) h = h.slice(0, 6);
    colors.push("#" + h.toUpperCase());
  }

  // rgb(255, 0, 0) / rgba(...)
  for (const m of text.matchAll(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/g)) {
    colors.push(toHex(+m[1], +m[2], +m[3]));
  }

  // hsl(120, 50%, 50%)
  for (const m of text.matchAll(
    /hsla?\(\s*([\d.]+)[,\s]+([\d.]+)%[,\s]+([\d.]+)%/g,
  )) {
    const h = +m[1] / 360,
      s = +m[2] / 100,
      l = +m[3] / 100;
    const f = (n: number) => {
      const k = (n + h * 12) % 12;
      return (
        l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))
      );
    };
    colors.push(toHex(f(0) * 255, f(8) * 255, f(4) * 255));
  }

  // bare hex without #: "FF5733" in json/csv/txt
  if (colors.length === 0) {
    for (const m of text.matchAll(/\b([0-9a-fA-F]{6})\b/g)) {
      colors.push("#" + m[1].toUpperCase());
    }
  }

  return dedupe(colors);
}

/* ---------- .gpl (GIMP palette: "R G B  name" lines) ---------- */
function parseGpl(text: string): string[] {
  const colors: string[] = [];
  for (const line of text.split("\n")) {
    const m = line.trim().match(/^(\d{1,3})\s+(\d{1,3})\s+(\d{1,3})\b/);
    if (m) colors.push(toHex(+m[1], +m[2], +m[3]));
  }
  return dedupe(colors);
}

/* ---------- .aco (Adobe Color Swatch) ---------- */
function parseAco(buf: ArrayBuffer): string[] {
  const v = new DataView(buf);
  const colors: string[] = [];
  let off = 0;

  while (off + 4 <= buf.byteLength) {
    const version = v.getUint16(off);
    const count = v.getUint16(off + 2);
    off += 4;
    if (version !== 1 && version !== 2) break;

    for (let i = 0; i < count && off + 10 <= buf.byteLength; i++) {
      const space = v.getUint16(off);
      const w = v.getUint16(off + 2),
        x = v.getUint16(off + 4);
      const y = v.getUint16(off + 6),
        z = v.getUint16(off + 8);
      off += 10;

      if (space === 0)
        colors.push(toHex(w >> 8, x >> 8, y >> 8)); // RGB
      else if (space === 2) {
        // CMYK, stored inverted
        const c = 1 - w / 65535,
          m = 1 - x / 65535;
        const yy = 1 - y / 65535,
          k = 1 - z / 65535;
        colors.push(
          toHex(
            255 * (1 - c) * (1 - k),
            255 * (1 - m) * (1 - k),
            255 * (1 - yy) * (1 - k),
          ),
        );
      } else if (space === 8) {
        // grayscale
        const g = Math.round((w / 10000) * 255);
        colors.push(toHex(g, g, g));
      }
      // HSB(1) / Lab(7) skipped, rare in swatches

      if (version === 2 && off + 4 <= buf.byteLength) {
        const nameLen = v.getUint32(off);
        off += 4 + nameLen * 2; // utf16 name incl null
      }
    }
    if (version === 2) break; // v2 is last section
  }
  return dedupe(colors);
}

/* ---------- .ase (Adobe Swatch Exchange) ---------- */
function parseAse(buf: ArrayBuffer): string[] {
  const v = new DataView(buf);
  const colors: string[] = [];
  const sig = String.fromCharCode(...new Uint8Array(buf, 0, 4));
  if (sig !== "ASEF") return [];

  const blocks = v.getUint32(8);
  let off = 12;

  for (let i = 0; i < blocks && off + 6 <= buf.byteLength; i++) {
    const type = v.getUint16(off);
    const len = v.getUint32(off + 2);
    const start = off + 6;

    if (type === 0x0001) {
      // color entry
      const nameLen = v.getUint16(start);
      let p = start + 2 + nameLen * 2;
      const model = String.fromCharCode(...new Uint8Array(buf, p, 4)).trim();
      p += 4;
      const f = () => {
        const val = v.getFloat32(p);
        p += 4;
        return val;
      };

      if (model === "RGB") colors.push(toHex(f() * 255, f() * 255, f() * 255));
      else if (model === "CMYK") {
        const c = f(),
          m = f(),
          y = f(),
          k = f();
        colors.push(
          toHex(
            255 * (1 - c) * (1 - k),
            255 * (1 - m) * (1 - k),
            255 * (1 - y) * (1 - k),
          ),
        );
      } else if (model === "Gray") {
        const g = f() * 255;
        colors.push(toHex(g, g, g));
      }
      // LAB skipped
    }
    off = start + len;
  }
  return dedupe(colors);
}

/* ---------- .act (Adobe Color Table: 256 x RGB) ---------- */
function parseAct(buf: ArrayBuffer): string[] {
  const bytes = new Uint8Array(buf);
  const count =
    buf.byteLength >= 772
      ? new DataView(buf).getUint16(768)
      : Math.min(256, Math.floor(buf.byteLength / 3));
  const colors: string[] = [];
  for (let i = 0; i < count; i++) {
    colors.push(toHex(bytes[i * 3], bytes[i * 3 + 1], bytes[i * 3 + 2]));
  }
  return dedupe(colors);
}

/* ---------- entry point ---------- */
export const IMPORT_ACCEPT =
  ".css,.json,.xml,.yaml,.yml,.toml,.txt,.csv,.svg,.gpl,.aco,.ase,.act";

export async function importColorsFromFile(
  file: File,
): Promise<{ name: string; colors: string[] }> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const name = file.name.replace(/\.[^.]+$/, "");
  let colors: string[] = [];

  if (ext === "aco") colors = parseAco(await file.arrayBuffer());
  else if (ext === "ase") colors = parseAse(await file.arrayBuffer());
  else if (ext === "act") colors = parseAct(await file.arrayBuffer());
  else if (ext === "gpl") colors = parseGpl(await file.text());
  else colors = parseText(await file.text());

  if (colors.length === 0) throw new Error("No colors found in file");
  return { name, colors };
}
