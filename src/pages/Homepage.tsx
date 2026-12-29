import { useState, useRef, useEffect } from "react";
import PaletteCard from "../components/PaletteCard";
import ColorCard from "../components/ColorCard";
import AddPaletteModal, {
  type NewPalette,
} from "../components/AddPaletteModal";
import PaletteContextMenu, {
  type EditField,
} from "../components/PaletteContextMenu";
import AddColorModal from "../components/AddColorModal";
import Toast, { toast } from "../components/Toast";
import AddPaletteMenu from "../components/AddPaletteMenu";
import { importColorsFromFile, IMPORT_ACCEPT } from "../lib/importColors";

type Palette = {
  id: number;
  name: string;
  description: string;
  color: string[];
  tags: string[];
  source: string;
};

const INITIAL: Palette[] = [
  {
    id: 2,
    name: "Palette 2",
    description: "",
    color: ["#ABB1FF", "#3DDB1A", "#154FDF", "#3E1ADB", "#987BA1"],
    tags: [],
    source: "",
  },
  {
    id: 1,
    name: "Palette 1",
    description: "",
    color: ["#12121A", "#2EABCE", "#346AFF", "#761ABD", "#9DBA12", "#BD1212"],
    tags: [],
    source: "",
  },
];

export default function HomePage() {
  const [palettes, setPalettes] = useState<Palette[]>(INITIAL);
  const [activeId, setActiveId] = useState(2);
  const [showModal, setShowModal] = useState(false);
  const [editingPalette, setEditingPalette] = useState<Palette | null>(null);
  const [editField, setEditField] = useState<EditField>("name");
  const [showColorModal, setShowColorModal] = useState(false);
  const [pageMenu, setPageMenu] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [over, setOver] = useState<{
    i: number;
    side: "before" | "after";
  } | null>(null);
  const [dropPaletteId, setDropPaletteId] = useState<number | "new" | null>(
    null,
  );
  const [dragPaletteIndex, setDragPaletteIndex] = useState<number | null>(null);
  const [overPalette, setOverPalette] = useState<{
    i: number;
    side: "before" | "after";
  } | null>(null);
  const [addMenu, setAddMenu] = useState<{ x: number; y: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pTimerRef = useRef<number | null>(null);

  const active = palettes.find((p) => p.id === activeId) ?? palettes[0];

  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;

      const t = e.target as HTMLElement;
      if (
        t.tagName === "INPUT" ||
        t.tagName === "TEXTAREA" ||
        t.isContentEditable
      )
        return;

      if (showModal || showColorModal || pageMenu || addMenu) return;

      const key = e.key.toLowerCase();

      if (key === "c") {
        e.preventDefault();
        setShowColorModal(true);
      }

      if (key === "p") {
        e.preventDefault();

        if (pTimerRef.current !== null) {
          // second P within 1s -> import from file
          window.clearTimeout(pTimerRef.current);
          pTimerRef.current = null;
          fileInputRef.current?.click();
          return;
        }

        // first P -> wait, maybe second is coming
        pTimerRef.current = window.setTimeout(() => {
          pTimerRef.current = null;
          setEditingPalette(null);
          setShowModal(true);
        }, 280);
      }

      if (key === "delete" || key === "backspace") {
  if (palettes.length <= 1) {
    toast("Can't delete the last palette");
    return;
  }
  e.preventDefault();
  deletePalette(activeId);
}
    };

    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [showModal, showColorModal, pageMenu, addMenu, palettes.length]);

  const updateActiveColors = (colors: string[]) => {
    setPalettes((prev) =>
      prev.map((p) => (p.id === active.id ? { ...p, color: colors } : p)),
    );
  };

  const deletePalette = (id: number) => {
    setPalettes((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (id === activeId && next.length > 0) setActiveId(next[0].id);
      return next;
    });
    toast("Palette deleted");
  };

  const handleSave = (np: NewPalette) => {
    if (editingPalette) {
      setPalettes((prev) =>
        prev.map((p) => (p.id === editingPalette.id ? { ...p, ...np } : p)),
      );
      toast("Changes saved");
    } else {
      const newPalette: Palette = { ...np, id: Date.now() };
      setPalettes((prev) => [newPalette, ...prev]);
      setActiveId(newPalette.id);
      toast("Palette created");
    }
    setShowModal(false);
    setEditingPalette(null);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingPalette(null);
  };

  const addToCurrent = (hex: string) => {
    updateActiveColors([...active.color, hex]);
    toast("Added color to current palette", hex);
  };

  const addToNewPalette = (hex: string) => {
    const p: Palette = {
      id: Date.now(),
      name: "Untitled",
      description: "",
      color: [hex],
      tags: [],
      source: "",
    };
    setPalettes((prev) => [p, ...prev]);
    toast("Added color to new palette", hex);
  };

  const endDrag = () => {
    setDragIndex(null);
    setOver(null);
    setDropPaletteId(null);
  };

  const dropColor = () => {
    if (dragIndex === null || !over) return endDrag();
    const next = [...active.color];
    const [moved] = next.splice(dragIndex, 1);
    let insertAt = over.i + (over.side === "after" ? 1 : 0);
    if (dragIndex < insertAt) insertAt--;
    next.splice(insertAt, 0, moved);
    updateActiveColors(next);
    endDrag();
  };

  const dropOnPalette = (targetId: number) => {
    if (dragIndex === null || targetId === active.id) return endDrag();
    const hex = active.color[dragIndex];
    setPalettes((prev) =>
      prev.map((p) => {
        if (p.id === active.id)
          return { ...p, color: p.color.filter((_, j) => j !== dragIndex) };
        if (p.id === targetId) return { ...p, color: [...p.color, hex] };
        return p;
      }),
    );
    toast("Color moved", hex);
    endDrag();
  };

  const dropOnNewPalette = () => {
    if (dragIndex === null) return endDrag();
    const hex = active.color[dragIndex];
    const p: Palette = {
      id: Date.now(),
      name: "Untitled",
      description: "",
      color: [hex],
      tags: [],
      source: "",
    };
    setPalettes((prev) => [
      p,
      ...prev.map((x) =>
        x.id === active.id
          ? { ...x, color: x.color.filter((_, j) => j !== dragIndex) }
          : x,
      ),
    ]);
    toast("New palette created", hex);
    endDrag();
  };

  const dropPaletteCard = () => {
    if (dragPaletteIndex === null || !overPalette) return;
    const next = [...palettes];
    const [moved] = next.splice(dragPaletteIndex, 1);
    let insertAt = overPalette.i + (overPalette.side === "after" ? 1 : 0);
    if (dragPaletteIndex < insertAt) insertAt--;
    next.splice(insertAt, 0, moved);
    setPalettes(next);
    setDragPaletteIndex(null);
    setOverPalette(null);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const imported = await importColorsFromFile(file);
      const now = Date.now();
      const newPalettes: Palette[] = imported.map((p, i) => ({
        id: now + i, // unique per palette
        name: p.name,
        description: "",
        color: p.color,
        tags: [],
        source: file.name,
      }));

      setPalettes((prev) => [...newPalettes, ...prev]);
      setActiveId(newPalettes[0].id);

      const total = newPalettes.reduce((s, p) => s + p.color.length, 0);
      toast(
        newPalettes.length === 1
          ? `Imported ${total} colors`
          : `Imported ${newPalettes.length} palettes, ${total} colors`,
        file.name,
      );
    } catch {
      toast("Import failed", "No colors found in file");
    }
  };

  if (!active) return null;

  return (
    <div
      className="min-h-screen px-6 py-6 text-white"
      onContextMenu={(e) => {
        e.preventDefault();
        setPageMenu({ x: e.clientX, y: e.clientY });
      }}
    >
      <Toast />

      <div className="flex gap-3 overflow-x-auto px-1 pt-2 pb-3">
        <button
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setAddMenu(addMenu ? null : { x: r.left, y: r.bottom + 8 });
          }}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes("application/x-hexvault-palette"))
              return;
            e.preventDefault();
            setDropPaletteId("new");
          }}
          onDragLeave={() => setDropPaletteId(null)}
          onDrop={(e) => {
            e.preventDefault();
            dropOnNewPalette();
          }}
          style={{
            height: 162,
            width: 64,
            background:
              dropPaletteId === "new"
                ? "linear-gradient(160deg, rgba(167,139,250,0.30), rgba(52,52,62,0.42) 60%)"
                : "linear-gradient(160deg, rgba(255,255,255,0.10) 0%, rgba(52,52,62,0.42) 55%, rgba(52,52,62,0.28) 100%)",
            backdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
            WebkitBackdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
            border:
              dropPaletteId === "new"
                ? "1px dashed rgba(167,139,250,0.90)"
                : "1px dashed rgba(255,255,255,0.28)",
            boxShadow:
              dropPaletteId === "new"
                ? "inset 0 1px 0 rgba(255,255,255,0.32), 0 0 28px rgba(139,92,246,0.60)"
                : "inset 0 1px 0 rgba(255,255,255,0.28), inset 0 -1px 0 rgba(255,255,255,0.05), 0 10px 24px rgba(0,0,0,0.35)",
          }}
          className="group flex shrink-0 items-center justify-center rounded-2xl p-2 transition-all duration-300 hover:-translate-y-1"
        >
          {/* vertical version of Add Color pill */}
          <span
            className="flex w-11 flex-col items-center gap-2 rounded-full py-4 transition duration-300 group-hover:scale-105"
            style={{
              background:
                "linear-gradient(160deg, rgba(167,139,250,0.16), rgba(255,255,255,0.06) 55%)",
              backdropFilter: "blur(20px) saturate(170%)",
              WebkitBackdropFilter: "blur(20px) saturate(170%)",
              border: "1px solid rgba(255,255,255,0.24)",
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.34), inset 0 -1px 0 rgba(255,255,255,0.06), 0 8px 24px rgba(0,0,0,0.28), 0 0 18px rgba(139,92,246,0.18)",
            }}
          >
            <span className="text-base leading-none text-violet-200/90 transition group-hover:text-white">
              {dragIndex !== null ? "＋" : "+"}
            </span>
            <kbd
              className="rounded-md px-2 py-0.5 font-mono text-white/50"
              style={{
                fontSize: 10,
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.18)",
                boxShadow: "inset 0 -1px 0 rgba(255,255,255,0.15)",
              }}
            >
              P
            </kbd>
          </span>
        </button>

        {palettes.map((p, pi) => (
          <div
            key={p.id}
            onDragOver={(e) => {
              if (
                e.dataTransfer.types.includes("application/x-hexvault-palette")
              )
                return;
              if (p.id === active.id) return;
              e.preventDefault();
              setDropPaletteId(p.id);
              setOver(null);
            }}
            onDragLeave={() => setDropPaletteId(null)}
            onDrop={(e) => {
              e.preventDefault();
              dropOnPalette(p.id);
            }}
            className="relative shrink-0 rounded-2xl transition"
            style={{
              outline:
                dropPaletteId === p.id
                  ? "2px solid #a78bfa"
                  : "2px solid transparent",
              outlineOffset: 3,
              boxShadow:
                dropPaletteId === p.id
                  ? "0 0 28px rgba(139,92,246,0.55)"
                  : "none",
              transform: dropPaletteId === p.id ? "scale(1.03)" : "none",
            }}
          >
            <PaletteCard
              name={p.name}
              colors={p.color}
              active={p.id === active.id}
              paletteData={{ id: p.id, name: p.name, color: p.color }}
              isDragging={dragPaletteIndex === pi}
              dropSide={overPalette?.i === pi ? overPalette.side : null}
              onDragStart={() => setDragPaletteIndex(pi)}
              onDragOverCard={(side) => setOverPalette({ i: pi, side })}
              onDropCard={dropPaletteCard}
              onDragEnd={() => {
                setDragPaletteIndex(null);
                setOverPalette(null);
              }}
              onSelect={() => setActiveId(p.id)}
              onEdit={(field) => {
                setEditingPalette(p);
                setEditField(field);
                setShowModal(true);
              }}
              onDelete={() => deletePalette(p.id)}
            />
            {dragIndex !== null && p.id !== active.id && (
              <div
                className="pointer-events-none absolute inset-x-2 bottom-2 z-10 rounded-lg bg-black/55 px-2 py-1 text-center text-white/90 backdrop-blur-md"
                style={{ fontSize: 11 }}
              >
                Drop to move here
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="my-5 h-px bg-white/10" />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {active.color.map((hex, i) => (
          <ColorCard
            key={i}
            hex={hex}
            onAddToCurrent={addToCurrent}
            onAddToNewPalette={addToNewPalette}
            isDragging={dragIndex === i}
            dropSide={over?.i === i ? over.side : null}
            onDragStart={() => setDragIndex(i)}
            onDragOverCard={(side) => {
              setOver({ i, side });
              setDropPaletteId(null);
            }}
            onDropCard={dropColor}
            onDragEnd={endDrag}
            onChange={(next) => {
              const nextColors = [...active.color];
              nextColors[i] = next;
              updateActiveColors(nextColors);
            }}
            onDelete={() => {
              updateActiveColors(active.color.filter((_, j) => j !== i));
              toast("Color deleted", hex);
            }}
          />
        ))}

        <button
          onClick={() => setShowColorModal(true)}
          style={{
            height: 180,
            background:
              "linear-gradient(135deg, rgba(255,255,255,0.10) 0%, rgba(52,52,62,0.42) 55%, rgba(52,52,62,0.28) 100%)",
            backdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
            WebkitBackdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
            border: "1px dashed rgba(255,255,255,0.30)",
            boxShadow:
              "inset 0 1px 0 rgba(255,255,255,0.28), inset 0 -1px 0 rgba(255,255,255,0.05), 0 10px 24px rgba(0,0,0,0.35)",
          }}
          className="group flex items-center justify-center rounded-2xl transition-all duration-300 hover:-translate-y-1"
        >
          <span
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium text-white/70 transition group-hover:text-white"
            style={{
              background: "rgba(255,255,255,0.08)",
              backdropFilter: "blur(20px) saturate(160%)",
              WebkitBackdropFilter: "blur(20px) saturate(160%)",
              border: "1px solid rgba(255,255,255,0.22)",
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.30), 0 8px 24px rgba(0,0,0,0.25)",
            }}
          >
            <span className="text-base leading-none">+</span> Add Color
            <kbd
              className="rounded-md px-1.5 py-0.5 font-mono text-white/50"
              style={{
                fontSize: 10,
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.18)",
                boxShadow: "inset 0 -1px 0 rgba(255,255,255,0.15)",
              }}
            >
              C
            </kbd>
          </span>
        </button>
      </div>

      {showModal && (
        <AddPaletteModal
          onClose={closeModal}
          onSave={handleSave}
          palette={editingPalette}
          initialFocus={editField}
        />
      )}
      {showColorModal && (
        <AddColorModal
          onClose={() => setShowColorModal(false)}
          onAdd={(hex) => {
            addToCurrent(hex);
            setShowColorModal(false);
          }}
        />
      )}
      {pageMenu && (
        <PaletteContextMenu
          x={pageMenu.x}
          y={pageMenu.y}
          palette={active}
          onClose={() => setPageMenu(null)}
          onPick={(field) => {
            setEditingPalette(active);
            setEditField(field);
            setShowModal(true);
          }}
          onDelete={() => deletePalette(active.id)}
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept={IMPORT_ACCEPT}
        onChange={handleImport}
        className="hidden"
      />

      {addMenu && (
        <AddPaletteMenu
          x={addMenu.x}
          y={addMenu.y}
          onClose={() => setAddMenu(null)}
          onManual={() => {
            setEditingPalette(null);
            setShowModal(true);
          }}
          onImport={() => fileInputRef.current?.click()}
        />
      )}
    </div>
  );
}
