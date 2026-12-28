import { PenLine, FileUp } from "lucide-react";

type Props = {
  x: number;
  y: number;
  onClose: () => void;
  onManual: () => void;
  onImport: () => void;
};

export default function AddPaletteMenu({
  x,
  y,
  onClose,
  onManual,
  onImport,
}: Props) {
  const items = [
    {
      Icon: PenLine,
      title: "Create manually",
      sub: "Type name & colors yourself",
      action: onManual,
    },
    {
      Icon: FileUp,
      title: "Import from file",
      sub: "CSS, JSON, ASE, ACO + 8 more",
      action: onImport,
    },
  ];

  return (
    <>
      <div
        className="fixed inset-0 z-70"
        onClick={onClose}
        onContextMenu={(e) => {
          e.preventDefault();
          onClose();
        }}
      />

      <div
        className="fixed z-[71] overflow-hidden rounded-2xl p-1.5 text-white"
        style={{
          left: Math.min(x, window.innerWidth - 256),
          top: Math.min(y, window.innerHeight - 150),
          width: 248,
          background: "rgba(52,52,62,0.42)",
          backdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
          WebkitBackdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
          border: "1px solid rgba(255,255,255,0.22)",
          boxShadow:
            "inset 0 1px 0 rgba(255,255,255,0.28), inset 0 -1px 0 rgba(255,255,255,0.05), 0 20px 48px rgba(0,0,0,0.50)",
        }}
      >
        {items.map(({ Icon, title, sub, action }) => (
          <button
            key={title}
            onClick={() => {
              onClose();
              action();
            }}
            className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-white/10"
          >
            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/85 transition group-hover:text-white"
              style={{
                background: "rgba(255,255,255,0.08)",
                backdropFilter: "blur(20px) saturate(160%)",
                WebkitBackdropFilter: "blur(20px) saturate(160%)",
                border: "1px solid rgba(255,255,255,0.22)",
                boxShadow:
                  "inset 0 1px 0 rgba(255,255,255,0.30), 0 8px 24px rgba(0,0,0,0.25)",
              }}
            >
              <Icon size={16} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium leading-tight">
                {title}
              </span>
              <span
                className="mt-0.5 block truncate text-white/45"
                style={{ fontSize: 11 }}
              >
                {sub}
              </span>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
