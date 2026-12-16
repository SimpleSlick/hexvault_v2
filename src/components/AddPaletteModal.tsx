import { useEffect, useRef, useState } from "react";
import type { EditField } from "./PaletteContextMenu";

export type NewPalette = {
  name: string;
  description: string;
  color: string[];
  tags: string[];
  source: string;
};

type EditingPalette = {
  name: string;
  description: string;
  color: string[];
  tags: string[];
  source: string;
};

type Props = {
  onClose: () => void;
  onSave: (p: NewPalette) => void;
  palette?: EditingPalette | null;
  initialFocus?: EditField;
};

export default function AddPaletteModal({
  onClose,
  onSave,
  palette,
  initialFocus = "name",
}: Props) {
  const isEditing = !!palette;

  const [name, setName] = useState(palette?.name ?? "");
  const [description, setDescription] = useState(palette?.description ?? "");
  const [tagsText, setTagsText] = useState(palette?.tags.join(", ") ?? "");
  const [source, setSource] = useState(palette?.source ?? "");
  const [colors, setColors] = useState<string[]>(
    palette?.color.length ? [...palette.color] : ["#12121A"]
  );

  const nameRef = useRef<HTMLInputElement>(null);
  const descRef = useRef<HTMLTextAreaElement>(null);
  const tagsRef = useRef<HTMLInputElement>(null);
  const sourceRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const map = {
      name: nameRef,
      description: descRef,
      tags: tagsRef,
      source: sourceRef,
    };
    const el = map[initialFocus]?.current;
    el?.focus();
    // @ts-ignore
    el?.select?.();
  }, [initialFocus]);

  const updateColor = (i: number, v: string) => {
    setColors((prev) => prev.map((c, j) => (j === i ? v : c)));
  };
  const addColor = () => setColors((prev) => [...prev, "#808080"]);
  const removeColor = (i: number) =>
    setColors((prev) => prev.filter((_, j) => j !== i));

  const handleSave = () => {
    onSave({
      name: name.trim() || "Untitled",
      description: description.trim(),
      color: colors.map((c) => c.trim()).filter(Boolean),
      tags: tagsText.split(",").map((t) => t.trim()).filter(Boolean),
      source: source.trim(),
    });
  };

  const inputCls =
    "w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2.5 text-sm text-white placeholder:text-white/40 outline-none backdrop-blur-md transition focus:border-white/35 focus:bg-white/[0.10]";

  return (
    // FIX 1: ONLY ONE overlay
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
      style={{
        background: "rgba(0,0,0,0.28)",
        backdropFilter: "blur(14px) saturate(140%)",
        WebkitBackdropFilter: "blur(14px) saturate(140%)",
      }}
    >
      {/* FIX 1: CARD is back - dark-grey glass */}
      <div
        className="max-h- w-full max-w-md overflow-y-auto rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "rgba(52,52,62,0.42)",
          backdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
          WebkitBackdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
          border: "1px solid rgba(255,255,255,0.22)",
          borderRadius: 20,
          boxShadow:
            "inset 0 1px 0 rgba(255,255,255,0.28), inset 0 -1px 0 rgba(255,255,255,0.05), 0 24px 60px rgba(0,0,0,0.45)",
        }}
      >
        <h2 className="text-lg font-semibold">
          {isEditing ? `Edit ${palette?.name}` : "New Palette"}
        </h2>

        <div className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-xs text-white/60">Palette name</label>
            <input ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} placeholder="Palette name" className={inputCls} />
          </div>

          <div>
            <label className="mb-1 block text-xs text-white/60">Description</label>
            <textarea ref={descRef} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description" rows={2} className={inputCls} />
          </div>

          <div>
            <label className="mb-1 block text-xs text-white/60">Tags (comma separated)</label>
            <input ref={tagsRef} value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="neon, pastel, dark" className={inputCls} />
          </div>

          <div>
            <label className="mb-1 block text-xs text-white/60">Source</label>
            <input ref={sourceRef} value={source} onChange={(e) => setSource(e.target.value)} placeholder="Where did you get it?" className={inputCls} />
          </div>

          <div>
            <label className="mb-2 block text-xs text-white/60">Colors • {colors.length}</label>
            <div className="space-y-2">
              {colors.map((c, i) => (
                <div key={i} className="flex items-center gap-2">
                  <label
                    className="relative h-10 w-12 shrink-0 cursor-pointer overflow-hidden rounded-lg"
                    style={{
                      background: /^#[0-9A-Fa-f]{6}$/.test(c) ? c : "#333",
                      border: "1px solid rgba(255,255,255,0.35)",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
                    }}
                  >
                    <input
                      type="color"
                      value={/^#[0-9A-Fa-f]{6}$/.test(c) ? c : "#808080"}
                      onChange={(e) => updateColor(i, e.target.value)}
                      className="absolute inset-0 cursor-pointer opacity-0"
                    />
                  </label>

                  <input
                    value={c}
                    onChange={(e) => updateColor(i, e.target.value)}
                    placeholder="#12121A"
                    maxLength={7}
                    className={`${inputCls} font-mono uppercase`}
                  />

                  {/* FIX 2: × is small again, NOT full-width */}
                  <button
                    onClick={() => removeColor(i)}
                    disabled={colors.length <= 1}
                    className="shrink-0 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-2.5 text-sm text-white/70 backdrop-blur-md transition hover:bg-white/[0.12] disabled:opacity-30"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={addColor}
              className="mt-2 w-full rounded-xl border border-dashed border-white/25 bg-white/[0.04] py-2 text-sm text-white/60 backdrop-blur-md transition hover:border-white/40 hover:text-white"
            >
              + Add color
            </button>
          </div>
        </div>

        {/* FIX 3: glass buttons */}
        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-white/[0.07] px-4 py-2 text-sm text-white/85 backdrop-blur-md transition hover:bg-white/[0.14]"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="rounded-xl border border-violet-300/30 bg-violet-500/70 px-4 py-2 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-violet-500/85"
          >
            {isEditing ? "Save changes" : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}