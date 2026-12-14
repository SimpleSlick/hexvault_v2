import { useState } from "react";

type Props = {
  hex: string;
  onChange: (next: string) => void;
};

export default function ColorCard({ hex, onChange }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(hex);

  return (
    <div
      className="flex h-[160px] flex-col justify-end rounded-xl p-3"
      style={{ background: hex }}
    >
      {editing ? (
        <input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => setEditing(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              if (/^#[0-9A-Fa-f]{6}$/.test(draft))
                onChange(draft.toUpperCase());
              setEditing(false);
            }
          }}
          className="rounded-md bg-white px-3 py-2 text-center text-sm font-bold text-black outline-none"
        />
      ) : (
        <button
          onClick={() => {
            setDraft(hex);
            setEditing(true);
          }}
          className="rounded-md bg-white px-3 py-2 text-sm font-bold text-black"
        >
          {hex}
        </button>
      )}
    </div>
  );
}
