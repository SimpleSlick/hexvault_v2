import { useEffect } from "react";
import { Type, AlignLeft, Tags, Link2, Trash2 } from "lucide-react";

export type EditField = "name" | "description" | "tags" | "source";

type Props = {
  x: number;
  y: number;
  onClose: () => void;
  onPick: (field: EditField) => void;
  onDelete: () => void;
};

const ITEMS: { label: string; field: EditField; hint: string; Icon: any }[] = [
  { label: "Edit palette name", field: "name", hint: "Name", Icon: Type },
  { label: "Edit description", field: "description", hint: "Description", Icon: AlignLeft },
  { label: "Edit tags", field: "tags", hint: "Tags", Icon: Tags },
  { label: "Edit source", field: "source", hint: "Source", Icon: Link2 },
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
    window.addEventListener("click", onClick); // FIXED: you had removeEventListener here
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onClick);
    };
  }, [onClose]);

  const left = Math.min(x, window.innerWidth - 270);
  const top = Math.min(y, window.innerHeight - 260);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      className="fixed z-50 overflow-hidden rounded-xl p-1.5"
      style={{
        left,
        top,
        width: 260,
        background: "rgba(18,18,22,0.72)",
        backdropFilter: "blur(32px) saturate(180%)",
        WebkitBackdropFilter: "blur(32px) saturate(180%)",
        border: "1px solid rgba(255,255,255,0.18)",
        boxShadow:
          "0 16px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.15)",
      }}
    >
      {ITEMS.map(({ label, field, hint, Icon }) => (
        <button
          key={field}
          onClick={() => {
            onPick(field);
            onClose();
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-white/90 transition hover:bg-white/10 hover:text-white"
          style={{ fontSize: 13 }}
        >
          <Icon size={15} className="shrink-0 text-white/60" />
          <span className="flex-1">{label}</span>
          <span className="text-white/40" style={{ fontSize: 11 }}>
            {hint}
          </span>
        </button>
      ))}

      <div className="mx-2 my-1 h-px bg-white/10" />

      <button
        onClick={() => {
          onDelete();
          onClose();
        }}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-red-400 transition hover:bg-red-500/15"
        style={{ fontSize: 13 }}
      >
        <Trash2 size={15} className="shrink-0" />
        Delete Palette
      </button>
    </div>
  );
}