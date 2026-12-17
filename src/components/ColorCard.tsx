import { useState } from "react";

type Props = { hex: string; onChange: (next: string) => void };

function hexToRgb(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export default function ColorCard({ hex, onChange }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(hex);
  const [copied, setCopied] = useState(false);
  const { r, g, b } = hexToRgb(hex);

  // BRIGHTNESS CHECK - 0 = black, 1 = white
  const brightness = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const isBright = brightness > 0.65;

  const commit = () => {
    if (/^#[0-9A-Fa-f]{6}$/.test(draft)) onChange(draft.toUpperCase());
    setEditing(false);
  };

  const copy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(hex);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  const glassBtn =
    "flex h-7 w-7 items-center justify-center rounded-full text-white/85 opacity-0 transition group-hover:opacity-100 hover:bg-white/20";

  // GLASS FLIPS BASED ON BRIGHTNESS
  const glassStyle: React.CSSProperties = isBright
    ? {
        // BRIGHT colour -> DARK glass
        background:
          "linear-gradient(135deg, rgba(28,28,38,0.42) 0%, rgba(28,28,38,0.28) 55%, rgba(28,28,38,0.20) 100%)",
        backdropFilter: "blur(20px) saturate(160%)",
        WebkitBackdropFilter: "blur(20px) saturate(160%)",
        border: "1px solid rgba(255,255,255,0.35)",
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -1px 0 rgba(0,0,0,0.10), 0 8px 24px rgba(0,0,0,0.20)",
      }
    : {
        // DARK colour -> LIGHT frosted glass (usual)
        background:
          "linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.08) 55%, rgba(255,255,255,0.04) 100%)",
        backdropFilter: "blur(20px) saturate(160%) brightness(1.08)",
        WebkitBackdropFilter: "blur(20px) saturate(160%) brightness(1.08)",
        border: "1px solid rgba(255,255,255,0.38)",
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(255,255,255,0.08), 0 8px 24px rgba(0,0,0,0.18)",
      };

  return (
    <div
      className="group relative overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1"
      style={{
        height: 180,
        background: `linear-gradient(160deg, ${hex} 0%, ${hex}dd 55%, ${hex}aa 100%)`,
        boxShadow: isBright
          ? "inset 0 0 0 1px rgba(0,0,0,0.10), 0 10px 24px rgba(0,0,0,0.35)"
          : "inset 0 1px 0 rgba(255,255,255,0.28), inset 0 0 0 1px rgba(255,255,255,0.12), 0 10px 24px rgba(0,0,0,0.35)",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = `inset 0 0 0 1px rgba(255,255,255,0.18), 0 18px 40px ${hex}66, 0 10px 24px rgba(0,0,0,0.35)`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = isBright
          ? "inset 0 0 0 1px rgba(0,0,0,0.10), 0 10px 24px rgba(0,0,0,0.35)"
          : "inset 0 1px 0 rgba(255,255,255,0.28), inset 0 0 0 1px rgba(255,255,255,0.12), 0 10px 24px rgba(0,0,0,0.35)";
      }}
    >
      {/* light sweep - softer on bright colours, else it washes out */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isBright
            ? "linear-gradient(180deg, transparent 55%, rgba(0,0,0,0.10) 100%)"
            : "radial-gradient(90% 70% at 20% 0%, rgba(255,255,255,0.28) 0%, transparent 55%), linear-gradient(180deg, transparent 55%, rgba(0,0,0,0.18) 100%)",
        }}
      />

      {/* GHOST HEX - black on bright, white on dark */}
      <p
        className="pointer-events-none absolute left-3 top-2.5 select-none font-mono font-black leading-none tracking-tighter"
        style={{
          fontSize: 32,
          color: isBright ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.45)",
          textShadow: isBright
            ? "none"
            : "0 1px 12px rgba(255,255,255,0.25)",
        }}
      >
        {hex.replace("#", "")}
      </p>

      {/* TOP ACTIONS - uses same flipped glass */}
      <div className="absolute right-2 top-2 flex gap-1.5">
        <label
          className={`${glassBtn} relative cursor-pointer`}
          style={{ ...glassStyle, fontSize: 11 }}
          title="Pick colour"
        >
          ◐
          <input
            type="color"
            value={hex}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </label>
        <button
          onClick={copy}
          className={glassBtn}
          style={{ ...glassStyle, fontSize: 11 }}
          title="Copy hex"
        >
          {copied ? "✓" : "⧉"}
        </button>
      </div>

      {/* GLASS BAR */}
      <div
        className="absolute inset-x-2 bottom-2 rounded-xl px-3 py-2.5"
        style={glassStyle}
      >
        {editing ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              if (e.key === "Escape") setEditing(false);
            }}
            maxLength={7}
            className="w-full bg-transparent font-mono font-bold uppercase text-white outline-none"
            style={{ fontSize: 17 }}
          />
        ) : (
          <button
            onClick={() => {
              setDraft(hex);
              setEditing(true);
            }}
            className="block text-left"
            title="Click to edit hex"
          >
            <span
              className="block font-mono font-bold uppercase leading-none tracking-wide text-white"
              style={{
                fontSize: 17,
                textShadow: "0 1px 6px rgba(0,0,0,0.35)",
              }}
            >
              {hex}
            </span>
            <span
              className="mt-1 block leading-none tracking-wide text-white/70"
              style={{ fontSize: 9 }}
            >
              rgb({r}, {g}, {b})
            </span>
          </button>
        )}
      </div>
    </div>
  );
}