import { useRef, useState } from "react";
import { Copy, X, Check, Plus, Layers, Info } from "lucide-react";
import {
  hexToRgb,
  toLab,
  toHslHsv,
  toCmyk,
  luminance,
  wavelengthFromHue,
  colorScales,
} from "../lib/colors";
import { toast } from "./Toast";

type Props = {
  hex: string;
  onClose: () => void;
  onAddToCurrent?: (hex: string) => void;
  onAddToNewPalette?: (hex: string) => void;
};

export default function ColorInfoModal({
  hex: initialHex,
  onClose,
  onAddToCurrent,
  onAddToNewPalette,
}: Props) {
  const [hex, setHex] = useState(initialHex);
  const [menu, setMenu] = useState<{
    x: number;
    y: number;
    color: string;
  } | null>(null);
  const clickTimer = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { r, g, b } = hexToRgb(hex);
  const { hsv, hsl, hue } = toHslHsv(r, g, b);
  const lab = toLab(r, g, b);
  const cmyk = toCmyk(r, g, b);
  const lum = luminance(hex);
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
      `${(lum * 100).toFixed(1)}%  •  ${lum < 0.5 ? "Dark color" : "Bright color"}`,
    ],
    ["Wavelength", wave ? `≈ ${wave} nm` : "—  non-spectral"],
    ["Frequency", freq ? `≈ ${freq.toFixed(1)} THz` : "—"],
  ];

  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (label: string, value: string) => {
    await navigator.clipboard.writeText(value);
    if (label === "menu") toast("Color copied", hex);
    setCopied(label);
    setTimeout(() => setCopied(null), 1000);
  };
  const scales = colorScales(hex);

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
        ref={scrollRef}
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
          Click row to copy • Click color for options • Double-click adds it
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
                      onClick={(e) => {
                        if (!color) return;
                        const { clientX, clientY } = e;
                        clickTimer.current = window.setTimeout(
                          () => setMenu({ x: clientX, y: clientY, color }),
                          220,
                        );
                      }}
                      onDoubleClick={() => {
                        if (!color) return;
                        if (clickTimer.current)
                          clearTimeout(clickTimer.current);
                        setMenu(null);
                        onAddToCurrent?.(color);
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        if (color)
                          setMenu({ x: e.clientX, y: e.clientY, color });
                      }}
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

      {menu && (
        <>
          <div
            className="fixed inset-0 z-[60]"
            onClick={(e) => {
              e.stopPropagation();
              setMenu(null);
            }}
          />
          <div
            className="fixed z-[61] overflow-hidden rounded-xl p-1.5"
            style={{
              left: Math.min(menu.x, window.innerWidth - 270),
              top: Math.min(menu.y, window.innerHeight - 240),
              width: 260,
              background: "rgba(18,18,22,0.72)",
              backdropFilter: "blur(32px) saturate(180%)",
              WebkitBackdropFilter: "blur(32px) saturate(180%)",
              border: "1px solid rgba(255,255,255,0.18)",
              boxShadow:
                "0 16px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.15)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 px-3 py-2">
              <span
                className="h-5 w-5 rounded-md"
                style={{
                  background: menu.color,
                  border: "1px solid rgba(255,255,255,0.35)",
                }}
              />
              <span
                className="font-mono font-bold text-white"
                style={{ fontSize: 13 }}
              >
                {menu.color}
              </span>
              {copied === "menu" && (
                <Check size={13} className="text-emerald-400" />
              )}
            </div>
            <div className="mx-2 my-1 h-px bg-white/10" />
            {[
              {
                label: "Add to current palette",
                Icon: Plus,
                fn: () => onAddToCurrent?.(menu.color),
              },
              {
                label: "Add to new palette",
                Icon: Layers,
                fn: () => onAddToNewPalette?.(menu.color),
              },
              {
                label: "Copy color value",
                Icon: Copy,
                fn: () => copy("menu", menu.color),
              },
              {
                label: "More info",
                Icon: Info,
                fn: () => {
                  setHex(menu.color);
                  scrollRef.current?.scrollTo({ top: 0 });
                },
              },
            ].map(({ label, Icon, fn }) => (
              <button
                key={label}
                onClick={() => {
                  fn();
                  setMenu(null);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-white/90 transition hover:bg-white/10 hover:text-white"
                style={{ fontSize: 13 }}
              >
                <Icon size={15} className="shrink-0 text-white/60" />
                {label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
