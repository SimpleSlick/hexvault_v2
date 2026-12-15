import { useState } from "react";
import PaletteCard from "../components/PaletteCard";
import ColorCard from "../components/ColorCard";
import AddPaletteModal, { type NewPalette } from "../components/AddPaletteModal";

type Palette = {
  id: number;
  name: string;
  description: string;
  color: string[];
  tags: string[];
  source: string;
};

const INITIAL: Palette[] = [
  { id: 2, name: "Palette 2", description: "", color: ["#ABB1FF", "#3DDB1A", "#154FDF", "#3E1ADB", "#987BA1"], tags: [], source: "" },
  { id: 1, name: "Palette 1", description: "", color: ["#12121A", "#2EABCE", "#346AFF", "#761ABD", "#9DBA12", "#BD1212"], tags: [], source: "" },
];

export default function HomePage() {
  // NO DB, NO FETCH — only useState on homepage
  const [palettes, setPalettes] = useState<Palette[]>(INITIAL);
  const [activeId, setActiveId] = useState(2);
  const [showModal, setShowModal] = useState(false);

  const active = palettes.find((p) => p.id === activeId) ?? palettes[0];

  const updateActiveColors = (colors: string[]) => {
    setPalettes(palettes.map((p) => (p.id === active.id ? { ...p, colors } : p)));
  };

  const handleSave = (np: NewPalette) => {
    const newPalette: Palette = { ...np, id: Date.now() };
    setPalettes([newPalette, ...palettes]);
    setActiveId(newPalette.id);
    setShowModal(false);
  };

    return (
    <div className="min-h-screen bg-[#141417] px-6 py-6 text-white">
      {/* TOP STRIP */}
      <div className="flex gap-3 overflow-x-auto pb-2">
        <button
          onClick={() => setShowModal(true)}
           style={{ height: 162, width: 64 }} 
          className="flex shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-white/25 bg-[#222228] text-2xl text-white/50 hover:border-violet-400/70 hover:text-white"
        >
          +
        </button>

        {palettes.map((p) => (
          <PaletteCard
            key={p.id}
            name={p.name}
            colors={p.color}
            active={p.id === active.id}
            onSelect={() => setActiveId(p.id)}
            onDelete={() => {
              if (palettes.length <= 1) return;
              const rest = palettes.filter((x) => x.id !== p.id);
              setPalettes(rest);
              if (p.id === active.id) setActiveId(rest[0].id);
            }}
          />
        ))}
      </div>

      <div className="my-5 h-px bg-white/10" />

      {/* MAIN COLORS */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {active.color.map((hex, i) => (
          <ColorCard
            key={i}
            hex={hex}
            onChange={(next) => {
              const nextColors = [...active.color];
              nextColors[i] = next;
              updateActiveColors(nextColors);
            }}
          />
        ))}

<button
  onClick={() => updateActiveColors([...active.color, "#808080"])}
  style={{ height: 180 }} // same as ColorCard
  className="flex items-center justify-center rounded-xl border-2 border-dashed border-white/30 bg-[#ececec] text-sm font-medium text-black/60 hover:border-violet-400/70 hover:bg-white hover:text-black"
>
    + Add Color
</button>
      </div>

      <p className="fixed bottom-4 left-6 text-xs text-white/30">
        Active: {active.name} • {active.color.length} colors
      </p>

      {showModal && (
        <AddPaletteModal onClose={() => setShowModal(false)} onSave={handleSave} />
      )}
    </div>
  );
}