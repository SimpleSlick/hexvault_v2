import { useRef, useState } from "react";
import { X, Pipette } from "lucide-react";
import { hslToHex, hexToHsl, parseColor } from "../lib/colors";

type Props = { onClose: () => void; onAdd: (hex: string) => void };

const glass: React.CSSProperties = {
  background: "rgba(52,52,62,0.42)",
  backdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
  WebkitBackdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
  border: "1px solid rgba(255,255,255,0.22)",
  boxShadow:
    "inset 0 1px 0 rgba(255,255,255,0.28), inset 0 -1px 0 rgba(255,255,255,0.05), 0 24px 60px rgba(0,0,0,0.45)",
};

const glassBtn =
  "border border-white/15 bg-white/[0.07] text-white/85 backdrop-blur-md transition hover:bg-white/[0.14] hover:text-white";

// only COMPLETE colors move the wheel while typing
function isComplete(v: string): boolean {
  const s = v.trim().toLowerCase();
  return (
    /^#?[0-9a-f]{6}([0-9a-f]{2})?$/.test(s) ||
    /^(rgba?|hsla?|hsva?)\(.*\)$/.test(s) ||
    /^\d{1,3}[\s,]+\d{1,3}[\s,]+\d{1,3}$/.test(s) ||
    /^\d{1,3}[\s,]+\d{1,3}%[\s,]+\d{1,3}%$/.test(s)
  );
}

// parseColor + bare hsl "210, 84%, 33%"
function detect(v: string) {
  const bare = v.trim().match(/^(\d{1,3})[\s,]+(\d{1,3})%[\s,]+(\d{1,3})%$/);
  return bare
    ? parseColor(`hsl(${bare[1]}, ${bare[2]}%, ${bare[3]}%)`)
    : parseColor(v);
}

export default function AddColorModal({ onClose, onAdd }: Props) {
  const [hsl, setHsl] = useState({ h: 234, s: 100, l: 83 });
  const [text, setText] = useState<string | null>(null);
  const wheelRef = useRef<HTMLDivElement>(null);
  const hex = hslToHex(hsl.h, hsl.s, hsl.l);

  // detected format for badge, only when complete
  const detected = text && isComplete(text) ? detect(text) : null;

  const setFromText = (v: string) => {
    setText(v); // never overwrite typing
    if (!isComplete(v)) return;
    const parsed = detect(v);
    if (parsed) setHsl(hexToHsl(parsed.hex));
  };

  const commitText = () => {
    if (text === null) return;
    const parsed = detect(text);
    if (parsed) setHsl(hexToHsl(parsed.hex));
    setText(null);
  };

  const pickWheel = (clientX: number, clientY: number) => {
    const rect = wheelRef.current!.getBoundingClientRect();
    const x = clientX - rect.left - rect.width / 2;
    const y = clientY - rect.top - rect.height / 2;
    const dist = Math.min(1, Math.hypot(x, y) / (rect.width / 2));
    let h = (Math.atan2(y, x) * 180) / Math.PI + 90;
    if (h < 0) h += 360;
    setHsl((p) => ({ ...p, h, s: dist * 100 }));
    setText(null);
  };

  const dragWheel = (e: React.PointerEvent) => {
    pickWheel(e.clientX, e.clientY);
    const move = (ev: PointerEvent) => pickWheel(ev.clientX, ev.clientY);
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const rad = ((hsl.h - 90) * Math.PI) / 180;
  const mx = 50 + Math.cos(rad) * (hsl.s / 2);
  const my = 50 + Math.sin(rad) * (hsl.s / 2);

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
        className="w-full rounded-2xl p-5 text-white"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 320, ...glass }}
      >
        <div className="mb-4 flex items-center justify-between">
          <p className="font-semibold" style={{ fontSize: 15 }}>Add color</p>
          <button onClick={onClose} className={`${glassBtn} rounded-full p-1.5 text-white/70`}>
            <X size={14} />
          </button>
        </div>

        <div className="mx-auto w-fit rounded-full p-1.5" style={glass}>
          <div
            ref={wheelRef}
            onPointerDown={dragWheel}
            className="relative cursor-crosshair touch-none rounded-full"
            style={{
              width: 196, height: 196,
              background:
                "radial-gradient(circle, #fff 0%, transparent 70%), conic-gradient(from 0deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)",
              border: "1px solid rgba(255,255,255,0.25)",
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.35), 0 12px 32px rgba(0,0,0,0.40)",
            }}
          >
            <div
              className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                left: `${mx}%`, top: `${my}%`, background: hex,
                border: "2px solid white", boxShadow: "0 2px 8px rgba(0,0,0,0.5)",
              }}
            />
          </div>
        </div>

        <input
          type="range" min={0} max={100} value={hsl.l}
          onChange={(e) => { setHsl((p) => ({ ...p, l: +e.target.value })); setText(null); }}
          className="mt-4 w-full cursor-pointer appearance-none rounded-full"
          style={{
            height: 14,
            background: `linear-gradient(to right, #000, ${hslToHex(hsl.h, hsl.s, 50)}, #fff)`,
            border: "1px solid rgba(255,255,255,0.20)",
          }}
        />
        <div className="mt-1 flex justify-between text-white/45" style={{ fontSize: 10 }}>
          <span>Dark</span>
          <span>Lightness {Math.round(hsl.l)}%</span>
          <span>Light</span>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-xl px-2 py-2" style={glass}>
          <div
            className="h-8 w-8 shrink-0 rounded-lg"
            style={{ background: hex, border: "1px solid rgba(255,255,255,0.35)" }}
          />
          <input
            value={text ?? hex}
            onChange={(e) => setFromText(e.target.value)}
            onBlur={commitText}
            onKeyDown={(e) => e.key === "Enter" && commitText()}
            placeholder="Enter the color value"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent font-mono font-bold text-white outline-none placeholder:text-white/40"
            style={{ fontSize: 13 }}
          />
          {detected && (
            <span
              className="shrink-0 rounded-md bg-white/10 px-1.5 py-0.5 text-white/60"
              style={{ fontSize: 10 }}
            >
              {detected.format}
            </span>
          )}
          <label
            className={`${glassBtn} shrink-0 cursor-pointer rounded-lg p-2 text-white/70`}
            title="Color picker"
          >
            <Pipette size={15} />
            <input
              type="color" value={hex}
              onChange={(e) => { setHsl(hexToHsl(e.target.value)); setText(null); }}
              className="hidden"
            />
          </label>
        </div>

        <div className="mt-4 flex gap-2">
          <button onClick={onClose} className={`${glassBtn} flex-1 rounded-xl py-2`} style={{ fontSize: 13 }}>
            Cancel
          </button>
          <button
            onClick={() => onAdd(detected?.hex ?? hex)}
            className="flex-1 rounded-xl border border-violet-300/30 bg-violet-500/70 py-2 font-semibold text-white backdrop-blur-md transition hover:bg-violet-500/85"
            style={{ fontSize: 13 }}
          >
            Add {detected?.hex ?? hex}
          </button>
        </div>
      </div>
    </div>
  );
}