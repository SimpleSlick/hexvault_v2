import { useEffect } from "react";

export type EditField = "name" | "description" | "tags" | "source";

type Props = {
  x: number;
  y: number;
  onClose: () => void;
  onPick: (field: EditField) => void;
  onDelete: () => void;
};

const ITEMS: { label: string; field: EditField; hint: string }[] = [
  { label: "Edit palette name", field: "name", hint: "Name" },
  { label: "Edit description", field: "description", hint: "Description" },
  { label: "Edit tags", field: "tags", hint: "Tags" },
  { label: "Edit source", field: "source", hint: "Source" },
];

export default function PaletteContextMenu({
  x,
  y,
  onClose,
  onPick,
  onDelete,
}: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onClick = () => onClose();
    window.addEventListener("keydown", onKey);
    window.removeEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onClick);
    };
  }, [onClose]);

  const left = Math.min(x, window.innerWidth - 250);
  const top = Math.min(y, window.innerHeight - 250);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="fixed z-50 w-[240px] overflow-hidden rounded-xl p-1.5"
      style={{
        left,
        top,
        background: "rgba(18,18,22,0.72)",
        backdropFilter: "blur(32px) saturate(180%)",
        WebkitBackdropFilter: "blur(32px) saturate(180%)",
        border: "1px solid rgba(255,255,255,0.18)",
        boxShadow:
          "0 16px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.15)",
      }}
    >
      {ITEMS.map((item) => (
        <button
          key={item.field}
          onClick={() => {
            onPick(item.field);
            onClose();
          }}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-[13px] text-white/90 transition hover:bg-white/10 hover:text-white"
        >
          {item.label}
          <span className="text-[11px] text-white/40">{item.hint}</span>
        </button>
      ))}

      <div className="mx-2 my-1.2 h-px bg-white/10" />

      <button
        onClick={() => {
          onDelete();
          onClose();
        }}
        className="w-full rounded-lg px-3 py-2.5 text-left text-[13px] text-red-400 transition hover:bg-red-500/15"
      >
        Delete Palette
      </button>
    </div>
  );
}
