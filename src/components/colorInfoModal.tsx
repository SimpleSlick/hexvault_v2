import { useState } from "react";
import { Copy, X, Check } from "lucide-react";

type Props = { hex: string; onClose: () => void };
type Lab = [number, number, number];

function hexToOklab(hex: string): Lab {
  const n = parseInt(hex.slice(1), 16);
  const lin = (v: number) => {
    v /= 255;
    return v <= 0.0405 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const r = lin((n >> 16) & 255),
    g = lin((n >> 8) & 255),
    b = lin(n & 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function okLabToHex([L, a, B]: Lab): string {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * B, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * B, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * B, 3);

  const enc = (v: number) => {
    v = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
    return Math.round(Math.max(0, Math.min(1, v)) * 255) // gamut clamp
      .toString(16)
      .padStart(2, "0");
  };

  return (
    "#" +
    enc(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s) +
    enc(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s) +
    enc(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
  ).toUpperCase();
}

function mixOklab(base: Lab, target: Lab, amount: number): string {
  return okLabToHex([
    base[0] + (target[0] - base[0]) * amount,
    base[1] + (target[1] - base[1]) * amount,
    base[2] + (target[2] - base[2]) * amount,
  ]);
}

function rotateHue(base: Lab, degrees: number): string {
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  return okLabToHex([
    base[0],
    base[1] * cos - base[2] * sin,
    base[1] * sin + base[2] * cos,
  ]);
}

// conversions
function toLab(r: number, b: number, g: number) {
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
  const g2 = (v: number) =>
    v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
  const [x, y, z] = [g2(X), g2(Y), g2(Z)];
  return {
    L: +(116 * y - 16).toFixed(1),
    a: +(500 * (x - y)).toFixed(1),
    b: +(200 * (y - z)).toFixed(1),
  };
}

function toHslHsv(r: number, g: number, b: number) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const l = (max + min) / 2;
  const hslS = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const hsvS = max ? d / max : 0;
  return {
    hsl: `${Math.round(h)}°, ${Math.round(hslS * 100)}%, ${Math.round(l * 100)}%`,
    hsv: `${Math.round(h)}°, ${Math.round(hsvS * 100)}%, ${Math.round(max * 100)}%`,
    hue: h,
  };
}

function wavelengthFromHue(h: number): number | null {
  const pts: [number, number][] = [
    [0, 650],
    [30, 600],
    [60, 570],
    [90, 550],
    [120, 530],
    [150, 510],
    [180, 490],
    [210, 475],
    [240, 460],
    [270, 430],
    [300, 400],
  ];
  if (h > 300) return null; // magenta / purple = non-spectral
  for (let i = 0; i < pts.length - 1; i++) {
    const [h1, w1] = pts[i],
      [h2, w2] = pts[i + 1];
    if (h >= h1 && h <= h2)
      return Math.round(w1 + ((w2 - w1) * (h - h1)) / (h2 - h1));
  }
  return 650;
}

export default function ColorInfoModal({ hex, onClose }: Props) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const { hsv, hsl, hue } = toHslHsv(r, g, b);
  const lab = toLab(r, g, b);

  const k = 1 - Math.max(r, g, b) / 255;
  const cmyk =
    k === 1
      ? "0%, 0%, 0%, 100%"
      : `${Math.round(((1 - r / 255 - k) / (1 - k)) * 100)}%, ${Math.round(((1 - g / 255 - k) / (1 - k)) * 100)}%, ${Math.round(((1 - b / 255 - k) / (1 - k)) * 100)}%, ${Math.round(k * 100)}%`;

  const lum = (v: number) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };

  const luminance = 0.2126 * lum(r) + 0.7152 * lum(g) + 0.0722 * lum(b);

  const wave = wavelengthFromHue(hue);
  const freq = wave ? 299792458 / (wave * 1e-9) / 1e12 : null;

  const rows: [string, string][] = [
    ["HEX", hex.toUpperCase()],
    ["RGB", `rgb(${r}, ${g}, ${b})`],
    [
      "RGB %",
      `rgb(${Math.round((r / 255) * 100)}%, ${Math.round((g / 255) * 100)}%, ${Math.round((b / 255) * 100)}%)`,
    ],
    [
      "Binary",
      `${r.toString(2).padStart(8, "0")} ${g.toString(2).padStart(8, "0")} ${b.toString(2).padStart(8, "0")}`,
    ],
    ["HSV", `hsv(${hsv})`],
    ["HSL", `hsl(${hsl})`],
    ["CMYK", `cmyk(${cmyk})`],
    ["LAB", `lab(${lab.L} ${lab.a} ${lab.b})`],
    [
      "Luminance",
      `${(luminance * 100).toFixed(1)}%  •  ${luminance < 0.5 ? "Dark color" : "Bright color"}`,
    ],
    ["Wavelength", wave ? `≈ ${wave} nm` : "—  non-spectral"],
    ["Frequency", freq ? `≈ ${freq.toFixed(1)} THz` : "—"],
  ];

  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (label: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(label);
    setTimeout(() => setCopied(null), 1000);
  };

  const steps = [0.85, 0.7, 0.55, 0.4, 0.25, 0.1];
  const base = hexToOklab(hex);

  const equidistant = (count: number) =>
    Array.from({ length: count }, (_, i) =>
      i === 0 ? hex.toUpperCase() : rotateHue(base, (360 / count) * i),
    );

  const scales: Record<string, string[]> = {
    tones: steps.map((a) => mixOklab(base, [base[0], 0, 0] as Lab, a)),
    tints: steps.map((a) => mixOklab(base, [1, 0, 0] as Lab, a)),
    shades: [...steps]
      .reverse()
      .map((a) => mixOklab(base, [0, 0, 0] as Lab, a)),

    complementary: [hex.toUpperCase(), rotateHue(base, 180)],
    "split-complementary": [
      hex.toUpperCase(),
      rotateHue(base, 150),
      rotateHue(base, 210),
    ],
    triadic: [hex.toUpperCase(), rotateHue(base, 120), rotateHue(base, 240)],
    square: [
      hex.toUpperCase(),
      rotateHue(base, 90),
      rotateHue(base, 180),
      rotateHue(base, 270),
    ],
    pentadic: [
      hex.toUpperCase(),
      rotateHue(base, 72),
      rotateHue(base, 144),
      rotateHue(base, 216),
      rotateHue(base, 288),
    ],
    hexodic: [
      hex.toUpperCase(),
      rotateHue(base, 60),
      rotateHue(base, 120),
      rotateHue(base, 180),
      rotateHue(base, 240),
      rotateHue(base, 300),
    ],
    analogous: [rotateHue(base, -30), hex.toUpperCase(), rotateHue(base, 30)],
    tetradic: [
      hex.toUpperCase(),
      rotateHue(base, 60),
      rotateHue(base, 180),
      rotateHue(base, 240),
    ],
    "accented analogous": [
      rotateHue(base, -30),
      hex.toUpperCase(),
      rotateHue(base, 30),
      rotateHue(base, 180),
    ],

    discordant: [
      hex.toUpperCase(),
      rotateHue(base, 30),
      rotateHue(base, 180),
      rotateHue(base, 210),
    ],
    septadic: equidistant(7), // 51.43° steps
    octadic: equidistant(8), // 45° steps
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
      style={{
        background: "rgba(0,0,0,0.28)",
        backdropFilter: "blur(14px) saturate(140%)",
        WebkitBackdropFilter: "blur(14px) saturate(140%)",
      }}
    >
      <div
        className="w-full max-w-xs overflow-y-auto rounded-2xl p-5 text-white"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxHeight: "90vh",
          maxWidth: "29vw",
          background: "rgba(52,52,62,0.42)",
          backdropFilter: "blur(32px) saturate(180%)",
          WebkitBackdropFilter: "blur(32px) saturate(180%)",
          border: "1px solid rgba(255,255,255,0.22)",
          boxShadow:
            "inset 0 1px 0 rgba(255,255,255,0.28), 0 24px 60px rgba(0,0,0,0.45)",
        }}
      >
        <div className="mb-1 flex items-start justify-between">
          <div
            className="h-16 flex-1 rounded-xl"
            style={{
              background: hex,
              border: "1px solid rgba(255,255,255,0.25)",
            }}
          />

          <button
            onClick={onClose}
            className="ml-2 shrink-0 rounded-full border border-white/15 bg-white/[0.07] p-1.5 text-white/70 hover:bg-white/[0.14]"
          >
            <X size={14} />
          </button>
        </div>

        <p className="font-mono font-bold" style={{ fontSize: 22 }}>
          {hex.toUpperCase()}
        </p>
        <p className="mt-0.5 text-white/50" style={{ fontSize: 11 }}>
          Click any row to copy
        </p>

        <div className="mt-4 space-y-1">
          {rows.map(([label, value]) => (
            <button
              key={label}
              onClick={() => copy(label, value)}
              className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left transition hover:bg-white/[0.07]"
            >
              <span className="shrink-0 text-white/50" style={{ fontSize: 12 }}>
                {label}
              </span>
              <span
                className="ml-auto truncate font-mono text-white/90"
                style={{ fontSize: 12 }}
              >
                {value}
              </span>
              {copied === label ? (
                <Check size={13} className="shrink-0 text-emerald-400" />
              ) : (
                <Copy size={13} className="shrink-0 text-white/30" />
              )}
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-4 border-t border-white/10 pt-4">
          {[
            { label: "Tones", count: 6 },
            { label: "Tints", count: 6 },
            { label: "Shades", count: 6 },
            { label: "Complementary", count: 2 },
            { label: "Split-complementary", count: 3 },
            { label: "Triadic", count: 3 },
            { label: "Analogous", count: 3 },
            { label: "Tetradic", count: 4 },
            { label: "Hexodic", count: 6 },
            { label: "Accented Analogous", count: 4 },
            { label: "Square", count: 4 },
            { label: "Discordant", count: 4 },
            { label: "Pentadic", count: 5 },
            { label: "Septadic", count: 7 },
            { label: "Octadic", count: 8 },
          ].map((section) => (
            <div key={section.label}>
              <p className="mb-1.5 text-white/70" style={{ fontSize: 13 }}>
                {section.label}
              </p>

              <div
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${section.count}, 1fr)` }}
              >
                {Array.from({ length: section.count }).map((_, i) => {
                  const color = scales[section.label.toLowerCase()]?.[i];
                  return (
                    <button
                      key={i}
                      title={color ?? ""}
                      onClick={() =>
                        color && copy(`${section.label}-${i}`, color)
                      }
                      className="rounded-lg transition hover:scale-[1.04]"
                      style={{
                        height: section.count === 6 ? 38 : 44,
                        background: color ?? "rgba(255,255,255,0.05)",
                        border: "1px solid rgba(255,255,255,0.22)",
                        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.12)",
                      }}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={onClose}
          className="mt-4 w-full rounded-xl border border-white/15 bg-white/[0.07] py-2 text-white/85 backdrop-blur-md transition hover:bg-white/[0.14]"
          style={{ fontSize: 13 }}
        >
          Close
        </button>
      </div>
    </div>
  );
}
