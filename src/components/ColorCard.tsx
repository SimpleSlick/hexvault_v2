import { useState } from "react";

type Props = { hex: string; onChange: (next: string) => void };

export default function ColorCard({ hex, onChange }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(hex);

  return (
    <div
      className="flex flex-col justify-end rounded-xl p-3"
      style={{
        height: 180, // <-- style, not h- — this was the thin-strip bug
        background: hex,
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.25), inset 0 0 0 1px rgba(255,255,255,0.10), 0 8px 18px rgba(0,0,0,0.35)",
      }}
    >
      {editing ? (
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => setEditing(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (/^#[0-9A-Fa-f]{6}$/.test(draft)) onChange(draft.toUpperCase());
              setEditing(false);
            }
          }}
          className="rounded-md bg-white px-3 py-2.5 text-center text-sm font-bold text-black shadow-lg outline-none"
        />
      ) : (
        <button
          onClick={() => { setDraft(hex); setEditing(true); }}
          className="rounded-md bg-white px-3 py-2.5 text-sm font-bold text-black shadow-[0_4px_12px_rgba(0,0,0,0.35)]"
        >
          {hex}
        </button>
      )}
    </div>
  );
}