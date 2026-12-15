import { useState } from "react";
import { toHex, placeHolder, type colorType } from "../utils/color";

export type NewPalette = {
  name: string;
  description: string;
  color: string[];
  tags: string[];
  source: string;
};

type Props = {
  onClose: () => void;
  onSave: (p: NewPalette) => void;
};

export default function AddPaletteModal({ onClose, onSave }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<colorType>("hex");
  const [rows, setRows] = useState<string[]>(["", "", ""]);
  const [tagText, setTagText] = useState("");
  const [source, setSource] = useState("");

  const hexes = rows.map((r) => toHex(type, r));
  const allValid = name.trim() !== "" && hexes.every((h) => h !== null);

  const handleSave = () => {
    if (!allValid) return;
    onSave({
      name: name.trim(),
      description: description.trim(),
      color: hexes as string[],
      tags: tagText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      source: source.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] rounded-xl bg-[#1c1c1c] p-6 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Add new Palette</h2>
          <button onClick={onClose} className="text-white/50 hover:text-white">
            X
          </button>
        </div>

        <label className="text-sm text-white/80">Palette Name: </label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter name...."
          className="mt-1 w-full rounded-xl border border-white/15 bg-transparent px-4 py-2.5 outline-none placeholder:text-white/30"
        />

        <label className="mt-4 block text-sm text-white/80">
          Description (optional):{" "}
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Enter description here..."
          rows={4}
          className="mt-1 w-full resize-none rounded-xl border border-white/15 bg-transparent px-4 py-2.5 outline-none placeholder:text-white/30"
        />

        <div className="mt-4 flex item-center justify-between">
          <span className="text-sm text-white/80">Colors: </span>
          <label className="flex items-center gap-2 text-sm">
            Type:
            <select
              value={type}
              onChange={(e) => setType(e.target.value as colorType)}
              className="rounded-lg bg-[#2a2a2a] px-2 py-1 outline-none"
            >
              <option value="hex">hex</option>
              <option value="rgb">rgb</option>
              <option value="hsl">hsl</option>
              <option value="hsv">hsv</option>
            </select>
          </label>
        </div>

        <div className="mt-2 space-y-2">
          {rows.map((row, i) => {
            const hex = hexes[i];
            return (
              <div key={i} className="flex items-center gap-2">
                <div
                  className="h-9 w-14 shrink-0 rounded-md border border-white/15"
                  style={{ background: hex ?? "#333" }}
                />

                <input
                  value={row}
                  onChange={(e) => {
                    const next = [...rows];
                    next[i] = e.target.value;
                    setRows(next);
                  }}
                  placeholder={placeHolder(type)}
                  className="flex-1 rounded-lg border border-white/15 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-white/30"
                />

                <span className="w-10 text-center text-white/30">—||—</span>
                <span className="w-16 truncate text-xs text-white/60">
                  {hex ?? "invalid"}
                </span>
                {rows.length > 1 && (
                  <button
                    onClick={() => setRows(rows.filter((_, j) => j !== i))}
                    className="text-white/40 hover:text-white"
                  >
                    ✕
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <button
          onClick={() => setRows([...rows, ""])}
          className="mt-2 text-sm text-white/60 hover:text-white"
        >
          + Add color
        </button>

        <label className="mt-4 block text-sm text-white/80">Tags: (Start with hash and comma separated)</label>
        <input 
        value={tagText}
          onChange={(e) => setTagText(e.target.value)}
          placeholder="Enter here... e.g. #neon, #dark"
          className="mt-1 w-full rounded-xl border border-white/15 bg-transparent px-4 py-2.5 outline-none placeholder:text-white/30"
        />

        <label className="mt-4 block text-sm text-white/80">Source: (optional)</label>
        <input
        value={source}
        onChange={(e) => setSource(e.target.value)}
        placeholder="Enter URL here..."
        className="mt-1 w-full rounded-xl border border-white/15 bg-transparent px-4 py-2.5 outline-none placeholder:text-white/30"
        />

        <div className="mt-6 flex justify-end gap-2">
            <button onClick={onClose} className="rounded-lg border border-white/20 px-4 py-2 text-sm">Cancel</button>
            <button
            onClick={handleSave}
            disabled={!allValid}
            className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-black disabled:opacity-40"
            >
                Save
            </button>
        </div>
      </div>
    </div>
  );
}