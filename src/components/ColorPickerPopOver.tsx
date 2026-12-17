import { useRef, useState } from "react";
import { Pipette, CircleDot, Square } from "lucide-react";
import { parseColor } from "../lib/parseColor";

type Props = {
  hex: string;
  x: number;
  y: number;
  onChange: (next: string) => void;
  onClose: () => void;
};

// HSV <-> HEX
function hexToHsv(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return { h, s: max ? (d / max) * 100 : 0, v: max * 100 };
}
function hsvToHex(h: number, s: number, v: number) {
  s /= 100; v /= 100;
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] :
    h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return "#" + [r, g, b].map((n) =>
    Math.round((n + m) * 255).toString(16).padStart(2, "0")
  ).join("").toUpperCase();
}

export default function ColorPickerPopover({ hex, x, y, onChange, onClose }: Props) {
  const [tab, setTab] = useState<"picker" | "wheel">("picker");
  const [hsv, setHsv] = useState(() => hexToHsv(hex));
  const [draft, setDraft] = useState(hex);
  const boxRef = useRef<HTMLDivElement>(null);
  const wheelRef = useRef<HTMLDivElement>(null);

  const current = hsvToHex(hsv.h, hsv.s, hsv.v);
  const n = parseInt(current.slice(1), 16);
  const rgb = { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };

  const update = (next: typeof hsv) => {
    setHsv(next);
    const nextHex = hsvToHex(next.h, next.s, next.v);
    setDraft(nextHex);
    onChange(nextHex); // LIVE - palette card changes while dragging
  };

  // drag helper
  const drag = (
    e: React.PointerEvent,
    el: HTMLDivElement | null,
    fn: (px: number, py: number, rect: DOMRect) => void
  ) => {
    if (!el) return;
    const move = (ev: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      fn(
        Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width)),
        Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height)),
        rect
      );
    };
    move(e.nativeEvent);
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const left = Math.min(x, window.innerWidth - 280);
  const top = Math.min(y, window.innerHeight - 420);

  const inputCls =
    "w-full rounded-lg border border-white/15 bg-white/[0.06] px-2 py-1.5 text-center font-mono text-white outline-none backdrop-blur-md focus:border-white/35";

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        onClick={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.preventDefault()}
        className="fixed z-50 overflow-hidden rounded-2xl"
        style={{
          left, top, width: 264,
          background: "rgba(52,52,62,0.42)",
          backdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
          WebkitBackdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
          border: "1px solid rgba(255,255,255,0.22)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.28), 0 24px 60px rgba(0,0,0,0.50)",
        }}
      >
        <div className="p-3">
          {tab === "picker" ? (
            <>
              {/* SV SQUARE */}
              <div
                ref={boxRef}
                onPointerDown={(e) =>
                  drag(e, boxRef.current, (px, py) =>
                    update({ ...hsv, s: px * 100, v: (1 - py) * 100 })
                  )
                }
                className="relative w-full cursor-crosshair touch-none overflow-hidden rounded-xl"
                style={{
                  height: 170,
                  background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv.h},100%,50%))`,
                  border: "1px solid rgba(255,255,255,0.25)",
                }}
              >
                <div
                  className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full"
                  style={{
                    left: `${hsv.s}%`, top: `${100 - hsv.v}%`,
                    background: current,
                    border: "2px solid white",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.45)",
                  }}
                />
              </div>

              {/* preview + hue */}
              <div className="mt-3 flex items-center gap-2.5">
                <div className="h-8 w-8 shrink-0 rounded-full"
                  style={{ background: current, border: "1px solid rgba(255,255,255,0.35)" }} />
                <input type="range" min={0} max={360} value={hsv.h}
                  onChange={(e) => update({ ...hsv, h: +e.target.value })}
                  className="w-full cursor-pointer appearance-none rounded-full"
                  style={{
                    height: 12,
                    background: "linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)",
                  }} />
              </div>

              {/* HEX + RGB */}
              <input
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  const p = parseColor(e.target.value);
                  if (p) { setHsv(hexToHsv(p.hex)); onChange(p.hex); }
                }}
                placeholder="Enter the color value"
                className={`${inputCls} mt-3 uppercase`}
                style={{ fontSize: 13 }}
              />
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(["r", "g", "b"] as const).map((k) => (
                  <div key={k}>
                    <input
                      value={rgb[k]}
                      onChange={(e) => {
                        const next = { ...rgb, [k]: Math.max(0, Math.min(255, +e.target.value || 0)) };
                        const p = parseColor(`rgb(${next.r},${next.g},${next.b})`);
                        if (p) { setHsv(hexToHsv(p.hex)); setDraft(p.hex); onChange(p.hex); }
                      }}
                      className={inputCls} style={{ fontSize: 13 }}
                    />
                    <p className="mt-1 text-center text-white/50" style={{ fontSize: 10 }}>
                      {k.toUpperCase()}
                    </p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              {/* COLOR WHEEL */}
              <div className="flex justify-center py-1">
                <div
                  ref={wheelRef}
                  onPointerDown={(e) =>
                    drag(e, wheelRef.current, (px, py) => {
                      const dx = px - 0.5, dy = py - 0.5;
                      const dist = Math.min(1, Math.sqrt(dx * dx + dy * dy) * 2);
                      let angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
                      if (angle < 0) angle += 360;
                      update({ ...hsv, h: angle, s: dist * 100 });
                    })
                  }
                  className="relative cursor-crosshair touch-none rounded-full"
                  style={{
                    width: 180, height: 180,
                    background:
                      "radial-gradient(circle, #fff 0%, transparent 70%), conic-gradient(#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)",
                    border: "1px solid rgba(255,255,255,0.30)",
                    boxShadow: "0 12px 32px rgba(0,0,0,0.40), inset 0 1px 0 rgba(255,255,255,0.35)",
                  }}
                >
                  <div
                    className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full"
                    style={{
                      left: `${50 + Math.sin((hsv.h * Math.PI) / 180) * (hsv.s / 2)}%`,
                      top: `${50 - Math.cos((hsv.h * Math.PI) / 180) * (hsv.s / 2)}%`,
                      background: current,
                      border: "2px solid white",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.45)",
                    }}
                  />
                </div>
              </div>

              {/* BAR 1 - brightness */}
              <input type="range" min={0} max={100} value={hsv.v}
                onChange={(e) => update({ ...hsv, v: +e.target.value })}
                className="mt-3 w-full cursor-pointer appearance-none rounded-full"
                style={{
                  height: 14,
                  background: `linear-gradient(to right,#000,${hsvToHex(hsv.h, hsv.s, 100)})`,
                }} />

              {/* BAR 2 - hex value */}
              <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-2.5 py-2 backdrop-blur-md">
                <div className="h-6 w-6 shrink-0 rounded-md"
                  style={{ background: current, border: "1px solid rgba(255,255,255,0.35)" }} />
                <input
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    const p = parseColor(e.target.value);
                    if (p) { setHsv(hexToHsv(p.hex)); onChange(p.hex); }
                  }}
                  placeholder="Enter the color value"
                  className="w-full bg-transparent font-mono font-bold uppercase text-white outline-none placeholder:text-white/40"
                  style={{ fontSize: 14 }}
                />
                <span className="shrink-0 text-white/50" style={{ fontSize: 11 }}>
                  rgb({rgb.r},{rgb.g},{rgb.b})
                </span>
              </div>
            </>
          )}
        </div>

        {/* BOTTOM TABS - your red line */}
        <div className="flex border-t border-white/15">
          <button
            onClick={() => setTab("picker")}
            className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 transition ${
              tab === "picker" ? "bg-white/[0.12] text-white" : "text-white/55 hover:text-white"
            }`}
            style={{ fontSize: 12 }}
          >
            <Square size={13} /> color picker
          </button>
          <button
            onClick={() => setTab("wheel")}
            className={`flex flex-1 items-center justify-center gap-1.5 border-l border-white/15 py-2.5 transition ${
              tab === "wheel" ? "bg-white/[0.12] text-white" : "text-white/55 hover:text-white"
            }`}
            style={{ fontSize: 12 }}
          >
            <CircleDot size={13} /> color wheel
          </button>
        </div>
      </div>
    </>
  );
}