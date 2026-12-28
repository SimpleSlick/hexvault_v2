export type ImportedPalette = { name: string; color: string[] };

const normalizeHex = (v: unknown): string | null => {
  if (typeof v !== "string") return null;
  const m = v.trim().match(/^#?([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3)
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  return "#" + h.toUpperCase();
};

// one schema -> one palette
function paletteFromObject(
  obj: any,
  fellBackName: string,
): ImportedPalette | null {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;

  const raw =
    obj.colors ?? obj.color ?? obj.palette ?? obj.swatches ?? obj.hexes;
  if (!Array.isArray(raw)) return null;

  const colors = raw
    .map((c: any) =>
      normalizeHex(typeof c === "string" ? c : (c?.hex ?? c?.value)),
    )
    .filter(Boolean) as string[];
  if (colors.length === 0) return null;

  return {
    name: obj.name ?? obj.title ?? fellBackName,
    color: dedupe(colors),
  };
}

function collectPalettes(data: any, fallbackName: string): ImportedPalette[] {
  // [ {name, colors}, {name, colors} ]  <- multiple schemas
  if (Array.isArray(data)) {
    // ["#FFF", "#000"] plain color array = one palette
    if (data.every((d) => typeof d === "string")) {
      const colors = data.map(normalizeHex).filter(Boolean) as string[];
      return colors.length
        ? [{ name: fallbackName, color: dedupe(colors) }]
        : [];
    }
    return data
      .map((d, i) => paletteFromObject(d, `${fallbackName} ${i + 1}`))
      .filter(Boolean) as ImportedPalette[];
  }

  if (data && typeof data === "object") {
    // { palettes: [ {...}, {...} ] }
    if (Array.isArray(data.palettes))
      return collectPalettes(data.palettes, fallbackName);

    // { name, colors } single schema
    const single = paletteFromObject(data, fallbackName);
    if (single) return [single];

    // { "Palette 1": ["#FFF"], "Palette 2": ["#000"] } map style
    return Object.entries(data)
      .map(([name, raw]) =>
        Array.isArray(raw)
          ? paletteFromObject({ name, colors: raw }, name)
          : paletteFromObject(raw, name),
      )
      .filter(Boolean) as ImportedPalette[];
  }

  return [];
}

function parseJson(text: string, fallbackName: string): ImportedPalette[] {
  try {
    return collectPalettes(JSON.parse(text), fallbackName);
  } catch {
    const palettes: ImportedPalette[] = [];
    let depth = 0,
      start = -1,
      inString = false,
      escaped = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === "{") {
        if (depth === 0) start = i;
        depth++;
      } else if (ch === "}") {
        depth--;
        if (depth === 0 && start >= 0) {
          try {
            palettes.push(
              ...collectPalettes(
                JSON.parse(text.slice(start, i + 1)),
                fallbackName,
              ),
            );
          } catch {}
          start = -1;
        }
      }
    }
    return palettes;
  }
}

function parseXML(text: string, fallBackName: string): ImportedPalette[] {
  const body = text.replace(/<\?xml[^>]*\?>/i, "");
  const doc = new DOMParser().parseFromString(
    `<root>${body}</root>`,
    "text/xml",
  );

  if (doc.querySelector("parsererror")) return [];

  const paletteEls = [...doc.querySelectorAll("palette")];
  if (paletteEls.length === 0) {
    const color = [...doc.querySelectorAll("color, swatch")]
      .map((el) => normalizeHex(el.getAttribute("hex") ?? el.textContent))
      .filter(Boolean) as string[];
    return color.length ? [{ name: fallBackName, color: dedupe(color) }] : [];
  }

  return paletteEls
    .map((el, i) => {
      const color = [...el.querySelectorAll("color, swatch")]
        .map((c) => normalizeHex(c.getAttribute("hex") ?? c.textContent))
        .filter(Boolean) as string[];
      return {
        name:
          el.getAttribute("name") ??
          el.querySelector("name")?.textContent?.trim() ??
          `${fallBackName} ${i + 1}`,
        color: dedupe(color),
      };
    })
    .filter((p) => p.color.length > 0);
}

function parseYaml(text: string, fallbackName: string): ImportedPalette[] {
  const palettes: ImportedPalette[] = [];
  let current: ImportedPalette | null = null as ImportedPalette | null;
  let collecting = false;

  const unquote = (s: string) => s.trim().replace(/^["']|["']$/g, "");
  const hexesIn = (s: string) =>
    (s.match(/#?[0-9a-fA-F]{6}\b|#?[0-9a-fA-F]{3}\b/g) ?? [])
      .map(normalizeHex)
      .filter(Boolean) as string[];

  const start = (name: string) => {
    current = { name: unquote(name) || fallbackName, color: [] };
    palettes.push(current);
    collecting = false;
  };

  for (const rawLine of text.split("\n")) {
    const line = rawLine.replace(/\t/g, "  ");
    const trimmed = line.trim();
    if (!trimmed || trimmed === "---" || trimmed.startsWith("# ")) continue;

    // - name: X   or   name: X   -> new palette
    const nameMatch = trimmed.match(/^-?\s*name:\s*(.+)$/i);
    if (nameMatch) {
      start(nameMatch[1]);
      continue;
    }

    // colors: ["#FFF", "#000"]  inline
    const inline = trimmed.match(
      /^-?\s*(?:colors?|palette|swatches):\s*\[(.*)\]$/i,
    );
    if (inline) {
      if (!current) start(fallbackName);
      current!.color.push(...hexesIn(inline[1]));
      collecting = false;
      continue;
    }

    // colors:   -> following "- #HEX" lines belong here
    if (/^-?\s*(?:colors?|palette|swatches):\s*$/i.test(trimmed)) {
      if (!current) start(fallbackName);
      collecting = true;
      continue;
    }

    // palettes:  wrapper, ignore
    if (/^palettes:\s*$/i.test(trimmed)) continue;

    // - "#ABB1FF"
    const item = trimmed.match(/^-\s*["']?(#[0-9a-fA-F]{3,6})["']?$/);
    if (item && collecting && current) {
      const hex = normalizeHex(item[1]);
      if (hex) current.color.push(hex);
      continue;
    }

    // Palette 2:   map style, name is the key
    const mapKey = line.match(/^([^\s\-][^:]*):\s*(\[.*\])?\s*$/);
    if (
      mapKey &&
      !/^(name|colors?|palette|swatches|palettes)$/i.test(mapKey[1].trim())
    ) {
      start(mapKey[1]);
      if (mapKey[2]) current!.color.push(...hexesIn(mapKey[2]));
      else collecting = true; // colors listed under it
      continue;
    }
  }

  return palettes
    .map((p) => ({ ...p, color: dedupe(p.color) }))
    .filter((p) => p.color.length > 0);
}

function parseToml(text: string, fallbackName: string): ImportedPalette[] {
  const palettes: ImportedPalette[] = [];
  let current: ImportedPalette | null = null as ImportedPalette | null;
  let arrayBuffer: string | null = null;

  const unquote = (s: string) => s.trim().replace(/^["']|["']$/g, "");
  const hexesIn = (s: string) =>
    (s.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) ?? [])
      .map(normalizeHex)
      .filter(Boolean) as string[];

  const start = (name: string) => {
    current = { name: unquote(name) || fallbackName, color: [] };
    palettes.push(current);
  };

  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    // inside multiline colors = [ ... ]
    if (arrayBuffer !== null) {
      arrayBuffer += line;
      if (line.includes("]")) {
        if (!current) start(fallbackName);
        current!.color.push(...hexesIn(arrayBuffer));
        arrayBuffer = null;
      }
      continue;
    }

    // [[palette]] / [[palettes]] -> new palette, name comes next
    if (/^\[\[\s*(palettes?|swatches)\s*\]\]$/i.test(line)) {
      start(fallbackName);
      continue;
    }

    // [Palette 2] / ["Palette 2"] -> table name is palette name
    const table = line.match(/^\[\s*["']?([^"'\]]+)["']?\s*\]$/);
    if (table) {
      const name = table[1].trim();
      start(/^(palettes?|swatches)$/i.test(name) ? fallbackName : name);
      continue;
    }

    // name = "Palette 2"
    const nameMatch = line.match(/^name\s*=\s*["'](.+)["']$/i);
    if (nameMatch) {
      // reuse current if it has no colors yet, else new palette
      if (!current || current.color.length > 0) start(nameMatch[1]);
      else current.name = nameMatch[1];
      continue;
    }

    // colors = ["#FFF", "#000"]  or multiline colors = [
    const colorsMatch = line.match(
      /^(?:colors?|palette|swatches)\s*=\s*\[(.*)$/i,
    );
    if (colorsMatch) {
      if (!current) start(fallbackName);
      if (colorsMatch[1].includes("]")) {
        current!.color.push(...hexesIn(colorsMatch[1]));
      } else {
        arrayBuffer = colorsMatch[1];
      }
      continue;
    }
  }

  return palettes
    .map((p) => ({ ...p, color: dedupe(p.color) }))
    .filter((p) => p.color.length > 0);
}

function parseTxt(text: string, fallBackName: string): ImportedPalette[] {
  const palettes: ImportedPalette[] = [];
  let current: ImportedPalette | null = null as ImportedPalette | null;

  const start = (name: string) => {
    current = { name: name.trim() || fallBackName, color: [] };
    palettes.push(current);
  };

  for (const rawLine of text.split("\n")) {
    const line = rawLine.trim();
    if (!line || line === "---" || line === "===") continue;

    // hex line: #ABB1FF  or  ABB1FF
    const hex = normalizeHex(line.replace(/,$/, ""));
    if (hex) {
      if (!current) start(fallBackName);
      current!.color.push(hex);
      continue;
    }

    const name =
      line.match(/^name:\s*(.+)$/i)?.[1] ??
      line.match(/^\[(.+)\]$/)?.[1] ??
      line;

    // reuse current if it has no colors yet (double name lines)
    if (!current || current.color.length > 0) start(name);
    else current.name = name.trim();
  }

  return palettes
    .map((p) => ({ ...p, color: dedupe(p.color) }))
    .filter((p) => p.color.length > 0);
}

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
): Promise<ImportedPalette[]> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const name = file.name.replace(/\.[^.]+$/, "");
  let palettes: ImportedPalette[] = [];

  if (ext === "json") {
    palettes = parseJson(await file.text(), name);
    // broken json, fall back to dumping hexes in one palette
    if (palettes.length === 0) {
      const colors = parseText(await file.text());
      if (colors.length) palettes = [{ name, color: colors }];
    }
  } else if (ext === "aco") {
    palettes = [{ name, color: parseAco(await file.arrayBuffer()) }];
  } else if (ext === "ase") {
    palettes = [{ name, color: parseAse(await file.arrayBuffer()) }];
  } else if (ext === "act") {
    palettes = [{ name, color: parseAct(await file.arrayBuffer()) }];
  } else if (ext === "gpl") {
    palettes = [{ name, color: parseGpl(await file.text()) }];
  } else if (ext === "xml") {
    palettes = parseXML(await file.text(), name);
    if (palettes.length === 0) {
      const colors = parseText(await file.text());
      if (colors.length) palettes = [{ name, color: colors }];
    }
  } else if (ext === "yaml") {
    palettes = parseYaml(await file.text(), name);
    if (palettes.length === 0) {
      const colors = parseText(await file.text());
      if (colors.length) palettes = [{ name, color: colors }];
    }
  } else if (ext === "toml") {
    palettes = parseToml(await file.text(), name);
    const colors = parseText(await file.text());
    if (colors.length) palettes = [{ name, color: colors }];
  } else if (ext === "txt") {
    palettes = parseTxt(await file.text(), name);
    const colors = parseText(await file.text());
    if (colors.length) palettes = [{ name, color: colors }];
  } else {
    palettes = [{ name, color: parseText(await file.text()) }];
  }

  palettes = palettes.filter((p) => p.color.length > 0);
  if (palettes.length === 0) throw new Error("No colors found in file");
  return palettes;
}
