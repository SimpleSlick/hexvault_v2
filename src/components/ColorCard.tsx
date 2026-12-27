import { useState } from "react";
import ColorContextMenu, { type ColorAction } from "./ColorContextMenu";
import { parseColor, hexToRgb, isBrightColor } from "../lib/colors";
import ColorPickerPopover from "./ColorPickerPopOver";
import { Pipette, Copy, Check } from "lucide-react";
import ColorInfoModal from "./colorInfoModal";
import { toast } from "./Toast";

type Props = {
  hex: string;
  onChange: (next: string) => void;
  onDelete: () => void;
  onAddToCurrent?: (hex: string) => void;
  onAddToNewPalette?: (hex: string) => void;
  // drag and drop
  isDragging?: boolean;
  dropSide?: "before" | "after" | null;
  onDragStart?: () => void;
  onDragOverCard?: (side: "before" | "after") => void;
  onDropCard?: () => void;
  onDragEnd?: () => void;
};

export default function ColorCard({
  hex: rawHex,
  onChange,
  onDelete,
  onAddToCurrent,
  onAddToNewPalette,
  isDragging,
  dropSide,
  onDragStart,
  onDragOverCard,
  onDropCard,
  onDragEnd,
}: Props) {
  const hex = parseColor(rawHex)?.hex ?? "#808080";
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(hex);
  const [copied, setCopied] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const { r, g, b } = hexToRgb(hex);
  const [picker, setPicker] = useState<{ x: number; y: number } | null>(null);

  const isBright = isBrightColor(hex);

  const commit = () => {
    const parsed = parseColor(draft);
    if (parsed) onChange(parsed.hex);
    setEditing(false);
  };

  const doCopy = async () => {
    await navigator.clipboard.writeText(hex);
    toast("Color copied", hex);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  const copy = (e: React.MouseEvent) => {
    e.stopPropagation();
    doCopy();
  };

  const handleAction = (action: ColorAction) => {
    if (action === "edit") {
      setPicker({ x: menu?.x ?? 200, y: menu?.y ?? 200 });
    }
    if (action === "copy") doCopy();
    if (action === "info") setShowInfo(true);
    if (action === "delete") onDelete();
  };

  const glassBtn =
    "flex h-7 w-7 items-center justify-center rounded-full text-white/85 opacity-0 transition group-hover:opacity-100 hover:bg-white/20";

  const glassStyle: React.CSSProperties = isBright
    ? {
        background:
          "linear-gradient(135deg, rgba(28,28,38,0.42) 0%, rgba(28,28,38,0.28) 55%, rgba(28,28,38,0.20) 100%)",
        backdropFilter: "blur(20px) saturate(160%)",
        WebkitBackdropFilter: "blur(20px) saturate(160%)",
        border: "1px solid rgba(255,255,255,0.35)",
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -1px 0 rgba(0,0,0,0.10), 0 8px 24px rgba(0,0,0,0.20)",
      }
    : {
        background:
          "linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.08) 55%, rgba(255,255,255,0.04) 100%)",
        backdropFilter: "blur(20px) saturate(160%) brightness(1.08)",
        WebkitBackdropFilter: "blur(20px) saturate(160%) brightness(1.08)",
        border: "1px solid rgba(255,255,255,0.38)",
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 0 rgba(255,255,255,0.08), 0 8px 24px rgba(0,0,0,0.18)",
      };

  return (
    <>
      <div className="relative">
        {/* insertion line */}
        {dropSide && !isDragging && (
          <div
            className="pointer-events-none absolute top-0 z-10 h-full rounded-full bg-white"
            style={{
              width: 3,
              left: dropSide === "before" ? -7 : "auto",
              right: dropSide === "after" ? -7 : "auto",
              boxShadow: "0 0 12px rgba(255,255,255,0.9)",
            }}
          />
        )}

        <div
          draggable={!editing}
          onDragStart={(e) => {
            e.dataTransfer.effectAllowed = "move";
            onDragStart?.();
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
            const rect = e.currentTarget.getBoundingClientRect();
            const side =
              e.clientX < rect.left + rect.width / 2 ? "before" : "after";
            onDragOverCard?.(side);
          }}
          onDrop={(e) => {
            e.preventDefault();
            onDropCard?.();
          }}
          onDragEnd={() => onDragEnd?.()}
          className="group relative cursor-grab overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1 active:cursor-grabbing"
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMenu({ x: e.clientX, y: e.clientY });
          }}
          style={{
            height: 180,
            opacity: isDragging ? 0.4 : 1,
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
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: isBright
                ? "linear-gradient(180deg, transparent 55%, rgba(0,0,0,0.10) 100%)"
                : "radial-gradient(90% 70% at 20% 0%, rgba(255,255,255,0.28) 0%, transparent 55%), linear-gradient(180deg, transparent 55%, rgba(0,0,0,0.18) 100%)",
            }}
          />

          <p
            className="pointer-events-none absolute left-3 top-2.5 select-none font-mono font-black uppercase leading-none tracking-tighter"
            style={{
              fontSize: 32,
              color: isBright ? "rgba(0,0,0,0.22)" : "rgba(255,255,255,0.45)",
              textShadow: isBright ? "none" : "0 1px 12px rgba(255,255,255,0.25)",
            }}
          >
            {hex.replace("#", "")}
          </p>

          <div className="absolute right-2 top-2 flex gap-1.5">
            <button
              draggable={false}
              onClick={(e) => {
                e.stopPropagation();
                const rect = e.currentTarget.getBoundingClientRect();
                setPicker({ x: rect.left - 200, y: rect.bottom + 8 });
              }}
              className={glassBtn}
              style={glassStyle}
              title="Pick colour"
            >
              <Pipette size={13} />
            </button>
            <button
              draggable={false}
              onClick={copy}
              className={glassBtn}
              style={glassStyle}
              title="Copy hex"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
            </button>
          </div>

          <div
            className="absolute inset-x-2 bottom-2 rounded-xl px-3 py-2.5"
            style={glassStyle}
          >
            {editing ? (
              <input
                autoFocus
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onBlur={commit}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commit();
                  if (e.key === "Escape") setEditing(false);
                }}
                placeholder="Enter the color value"
                className="w-full bg-transparent font-mono font-bold text-white outline-none placeholder:text-white/50"
                style={{ fontSize: 15 }}
              />
            ) : (
              <button
                draggable={false}
                onClick={() => {
                  setDraft(hex);
                  setEditing(true);
                }}
                className="block text-left"
                title="Click to edit"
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
      </div>

      {menu && (
        <ColorContextMenu
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          onPick={handleAction}
        />
      )}

      {picker && (
        <ColorPickerPopover
          hex={hex}
          x={picker.x}
          y={picker.y}
          onChange={onChange}
          onClose={() => setPicker(null)}
        />
      )}

      {showInfo && (
        <ColorInfoModal
          hex={hex}
          onClose={() => setShowInfo(false)}
          onAddToCurrent={onAddToCurrent}
          onAddToNewPalette={onAddToNewPalette}
        />
      )}
    </>
  );
}