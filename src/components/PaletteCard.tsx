import { useState } from "react";
import PaletteContextMenu, { type EditField } from "./PaletteContextMenu";

type Props = {
  name: string;
  colors: string[];
  active: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onEdit: (field: EditField) => void;
  isDragging?: boolean;
  dropSide?: "before" | "after" | null;
  paletteData?: { id: number; name: string; color: string[] };
  onDragStart?: () => void;
  onDragOverCard?: (side: "before" | "after") => void;
  onDropCard?: () => void;
  onDragEnd?: () => void;
};

export default function PaletteCard({
  name,
  colors,
  active,
  onSelect,
  onDelete,
  onEdit,
  isDragging,
  dropSide,
  paletteData,
  onDragStart,
  onDragOverCard,
  onDropCard,
  onDragEnd,
}: Props) {
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const bg = `
    radial-gradient(120% 120% at 15% 0%, ${colors[0]}cc 0%, transparent 55%),
    radial-gradient(120% 120% at 90% 100%, ${colors[colors.length - 1]}cc 0%, transparent 55%),
    linear-gradient(135deg, ${colors.join(", ")})
  `;

  return (
    <>
      <div className="relative">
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
          draggable
          onDragStart={(e) => {
            e.dataTransfer.effectAllowed = "copyMove";
            e.dataTransfer.setData(
              "application/x-hexvault-palette",
              JSON.stringify(paletteData),
            );
            onDragStart?.();
          }}
          onDragOver={(e) => {
            if (
              !e.dataTransfer.types.includes("application/x-hexvault-palette")
            )
              return;
            e.preventDefault();
            const rect = e.currentTarget.getBoundingClientRect();
            onDragOverCard?.(
              e.clientX < rect.left + rect.width / 2 ? "before" : "after",
            );
          }}
          onDrop={(e) => {
            if (
              !e.dataTransfer.types.includes("application/x-hexvault-palette")
            )
              return;
            e.preventDefault();
            e.stopPropagation();
            onDropCard?.();
          }}
          onDragEnd={() => onDragEnd?.()}
          onClick={onSelect}
          style={{
            width: 200,
            height: 162,
            flexShrink: 0,
            background: bg,
            opacity: isDragging ? 0.4 : 1,
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMenu({ x: e.clientX, y: e.clientY });
          }}
          className={`group relative cursor-grab overflow-hidden rounded-2xl transition-all duration-300 active:cursor-grabbing ${
            active
              ? "shadow-[0_20px_50px_rgba(0,0,0,0.50)]"
              : "shadow-[0_8px_24px_rgba(0,0,0,0.40)] hover:shadow-[0_14px_36px_rgba(0,0,0,0.55)]"
          }`}
        >
          <div
            className="absolute inset-0 scale-110"
            style={{ background: bg, filter: "blur(28px)", opacity: 0.9 }}
          />
          <div
            className="absolute inset-0"
            style={{ background: "rgba(0,0,0,0.18)" }}
          />

          <div
            className="absolute inset-2 flex flex-col justify-between rounded-xl px-3 py-2.5"
            style={{
              background: "rgba(255,255,255,0.07)",
              backdropFilter: "blur(32px) saturate(180%) brightness(1.08)",
              WebkitBackdropFilter:
                "blur(32px) saturate(180%) brightness(1.08)",
              border: "1px solid rgba(255,255,255,0.22)",
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.35), inset 0 -1px 0 rgba(255,255,255,0.04), 0 12px 32px rgba(0,0,0,0.30)",
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold leading-none text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                  {name}
                </p>
                <p className="mt-1.5 leading-none text-white/75">
                  {colors.length} colors
                </p>
              </div>
              <button
                draggable={false}
                onClick={(e) => {
                  e.stopPropagation();
                  const r = e.currentTarget.getBoundingClientRect();
                  setMenu({ x: r.right - 240, y: r.bottom + 6 });
                }}
                className="shrink-0 rounded-full px-2.5 py-1 text-white/90 transition hover:bg-white/20"
                style={{
                  background: "rgba(255,255,255,0.10)",
                  backdropFilter: "blur(20px)",
                  WebkitBackdropFilter: "blur(20px)",
                  border: "1px solid rgba(255,255,255,0.25)",
                }}
              >
                ...
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(5, 1fr)",
                gap: 6,
              }}
            >
              {(colors.length > 10 ? colors.slice(0, 9) : colors).map(
                (c, i) => (
                  <div
                    key={i}
                    title={c}
                    style={{
                      width: "100%",
                      height: 30,
                      borderRadius: 8,
                      background: c,
                      border: "1px solid rgba(255,255,255,0.50)",
                      boxShadow:
                        "inset 0 1px 0 rgba(255,255,255,0.35), 0 3px 8px rgba(0,0,0,0.28)",
                      flexShrink: 0,
                    }}
                  />
                ),
              )}

              {colors.length > 10 && (
                <div
                  title={colors.slice(9).join(", ")}
                  className="flex items-center justify-center font-semibold text-white"
                  style={{
                    width: "100%",
                    height: 30,
                    borderRadius: 8,
                    fontSize: 12,
                    background: "rgba(20,20,28,0.45)",
                    backdropFilter: "blur(20px) saturate(160%)",
                    WebkitBackdropFilter: "blur(20px) saturate(160%)",
                    border: "1px solid rgba(255,255,255,0.50)",
                    boxShadow:
                      "inset 0 1px 0 rgba(255,255,255,0.35), 0 3px 8px rgba(0,0,0,0.28)",
                    textShadow: "0 1px 4px rgba(0,0,0,0.8)",
                  }}
                >
                  +{colors.length - 9}
                </div>
              )}
            </div>
          </div>

          {active && (
            <div
              className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full font-bold text-white"
              style={{
                background: "rgba(255,255,255,0.12)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                border: "1px solid rgba(255,255,255,0.35)",
              }}
            >
              ✓
            </div>
          )}
        </div>
      </div>

      {menu && (
        <PaletteContextMenu
          x={menu.x}
          y={menu.y}
          palette={{ name, color: colors }}
          onClose={() => setMenu(null)}
          onPick={onEdit}
          onDelete={onDelete}
        />
      )}
    </>
  );
}
