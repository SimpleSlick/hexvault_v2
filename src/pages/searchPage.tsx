import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Plus, Check, Sparkles, X } from "lucide-react";
import { toast } from "../components/Toast";
import type { Palette } from "../App";
import PaletteDetailModal, {
  type DetailPalette,
} from "../components/PaletteDetailModal";

const glass: React.CSSProperties = {
  background:
    "linear-gradient(160deg, rgba(255,255,255,0.10), rgba(52,52,62,0.42) 55%, rgba(52,52,62,0.28))",
  backdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
  WebkitBackdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
  border: "1px solid rgba(255,255,255,0.22)",
  boxShadow:
    "inset 0 1px 0 rgba(255,255,255,0.28), 0 16px 40px rgba(0,0,0,0.35)",
};
const violet: React.CSSProperties = {
  background:
    "linear-gradient(135deg, rgba(139,92,246,0.60), rgba(109,40,217,0.42))",
  backdropFilter: "blur(20px) saturate(180%)",
  WebkitBackdropFilter: "blur(20px) saturate(180%)",
  border: "1px solid rgba(255,255,255,0.30)",
  boxShadow:
    "inset 0 1px 0 rgba(255,255,255,0.35), 0 12px 32px rgba(124,58,237,0.40)",
};

type Curated = { name: string; color: string[]; tags: string[] };

const CURATED: Curated[] = [
  {
    name: "Synthwave Night",
    color: ["#0F0C29", "#302B63", "#FF2E97", "#00E5FF", "#F9F002"],
    tags: ["dark", "neon", "vibrant", "purple", "pink"],
  },
  {
    name: "Ocean Depth",
    color: ["#03045E", "#0077B6", "#00B4D8", "#90E0EF", "#CAF0F8"],
    tags: ["cool", "blue", "calm"],
  },
  {
    name: "Sunset Ember",
    color: ["#370617", "#9D0208", "#DC2F02", "#F48C06", "#FFBA08"],
    tags: ["warm", "red", "orange", "dark"],
  },
  {
    name: "Matcha Cream",
    color: ["#606C38", "#283618", "#DDA15E", "#BC6C25", "#FEFAE0"],
    tags: ["earth", "green", "warm"],
  },
  {
    name: "Cotton Candy",
    color: ["#FFC8DD", "#FFAFCC", "#BDE0FE", "#A2D2FF", "#CDB4DB"],
    tags: ["pastel", "pink", "soft", "cool"],
  },
  {
    name: "Forest Mist",
    color: ["#081C15", "#1B4332", "#2D6A4F", "#74C69D", "#D8F3DC"],
    tags: ["dark", "green", "earth", "calm"],
  },
  {
    name: "Golden Hour",
    color: ["#582F0E", "#7F4F24", "#936639", "#A68A64", "#B6AD90"],
    tags: ["earth", "warm", "brown", "vintage"],
  },
  {
    name: "Cyber Lime",
    color: ["#0A0A0A", "#1A1A2E", "#B6FF00", "#00FF87", "#E8FF47"],
    tags: ["neon", "dark", "green", "vibrant"],
  },
  {
    name: "Lavender Haze",
    color: ["#10002B", "#3C096C", "#7B2CBF", "#C77DFF", "#E0AAFF"],
    tags: ["purple", "dark", "cool"],
  },
  {
    name: "Peach Sorbet",
    color: ["#FFD6BA", "#FFB4A2", "#E5989B", "#B5838D", "#6D6875"],
    tags: ["pastel", "warm", "pink", "soft"],
  },
  {
    name: "Arctic Mono",
    color: ["#0B132B", "#1C2541", "#3A506B", "#5BC0BE", "#FFFFFF"],
    tags: ["cool", "dark", "blue", "minimal"],
  },
  {
    name: "Retro Arcade",
    color: ["#22223B", "#4A4E69", "#9A8C98", "#C9ADA7", "#F2E9E4"],
    tags: ["vintage", "soft", "purple"],
  },
  {
    name: "Cherry Cola",
    color: ["#1A0505", "#6A040F", "#D00000", "#FFBA08", "#FFF3B0"],
    tags: ["warm", "red", "dark", "vibrant"],
  },
  {
    name: "Mint Soda",
    color: ["#004B23", "#007200", "#38B000", "#9EF01A", "#CCFF33"],
    tags: ["green", "vibrant", "fresh"],
  },
];

const MOODS = [
  "all",
  "dark",
  "pastel",
  "warm",
  "cool",
  "earth",
  "neon",
  "vibrant",
  "soft",
];

type Props = {
  palettes: Palette[];
  setPalettes: React.Dispatch<React.SetStateAction<Palette[]>>;
  activeId: number;
  setActiveId: React.Dispatch<React.SetStateAction<number>>;
};

export default function SearchPage({
  palettes,
  setPalettes,
  activeId,
  setActiveId,
}: Props) {
  const [query, setQuery] = useState("");
  const [mood, setMood] = useState("all");
  const [selected, setSelected] = useState<DetailPalette | null>(null);

  const q = query.trim().toLowerCase().replace(/^#/, "");

  const matches = (name: string, color: string[], tags: string[]) => {
    if (mood !== "all" && !tags.includes(mood)) return false;
    if (!q) return true;
    return (
      name.toLowerCase().includes(q) ||
      tags.some((t) => t.includes(q)) ||
      color.some((c) => c.toLowerCase().replace("#", "").includes(q))
    );
  };

  const mine = useMemo(
    () => palettes.filter((p) => matches(p.name, p.color, p.tags)),
    [palettes, q, mood],
  );
  const discover = useMemo(
    () => CURATED.filter((p) => matches(p.name, p.color, p.tags)),
    [q, mood],
  );

  const inVault = (c: Curated) =>
    palettes.some(
      (p) => p.name === c.name && p.color.join() === c.color.join(),
    );

  const addToVault = (c: Curated) => {
    const p: Palette = {
      id: Date.now(),
      name: c.name,
      description: "",
      color: c.color,
      tags: c.tags,
      source: "search",
    };
    setPalettes((prev) => [p, ...prev]);
    setActiveId(p.id);
    toast("Added to vault", c.name);
  };

  const copy = async (hex: string) => {
    await navigator.clipboard.writeText(hex);
    toast("Color copied", hex);
  };

  const card = (
    name: string,
    color: string[],
    tags: string[],
    footer: React.ReactNode,
    key: string,
    onOpen: () => void,
  ) => (
    <motion.div
      key={key}
      layout
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ type: "spring", stiffness: 260, damping: 26 }}
      whileHover={{ y: -6 }}
      onClick={onOpen}
      className="cursor-pointer overflow-hidden rounded-3xl p-3"
      style={glass}
    >
      <div
        className="flex overflow-hidden rounded-2xl"
        style={{ height: 110, gap: 4 }}
      >
        {color.map((c, i) => (
          <button
            key={c + i}
            title={"Copy " + c}
            onClick={(e) => {
              e.stopPropagation();
              copy(c);
            }}
            className="group relative flex-1 transition-all duration-500 hover:flex-[2.4]"
            style={{ background: c, borderRadius: 12 }}
          >
            <span
              className="absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-white opacity-0 transition group-hover:opacity-100"
              style={{
                background: "rgba(0,0,0,0.45)",
                backdropFilter: "blur(8px)",
                fontSize: 10,
              }}
            >
              {c}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-start justify-between gap-2 px-1">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{name}</p>
          <p className="truncate text-xs text-white/45">
            {color.length} colors
            {tags.length ? " · " + tags.slice(0, 3).join(" · ") : ""}
          </p>
        </div>
        {footer}
      </div>
    </motion.div>
  );

  return (
    <div className="px-6 py-6 text-white">
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="flex items-center gap-2.5 text-2xl font-bold">
          <Sparkles className="text-violet-400" /> Search Palettes
        </h1>
        <p className="mt-1 text-sm text-white/50">
          Search by name, mood or hex. Click a palette for details, a color to
          copy it.
        </p>
      </motion.div>

      {/* search bar */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="mt-6 flex items-center gap-3 rounded-full py-2 pl-5 pr-2"
        style={glass}
      >
        <Search size={19} className="shrink-0 text-violet-300" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try neon, pastel, sunset, #FF2E97…"
          className="w-full min-w-0 bg-transparent text- outline-none placeholder:text-white/35"
        />
        <AnimatePresence>
          {query && (
            <motion.button
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: 90 }}
              onClick={() => setQuery("")}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/70 hover:text-white"
              style={{
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.2)",
              }}
            >
              <X size={16} />
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>

      {/* mood chips */}
      <div className="mt-4 flex flex-wrap gap-2">
        {MOODS.map((m, i) => (
          <motion.button
            key={m}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 + i * 0.04 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => setMood(m)}
            className="relative rounded-full px-4 py-2 text-sm capitalize transition hover:-translate-y-0.5"
            style={mood === m ? violet : glass}
          >
            {m}
          </motion.button>
        ))}
      </div>

      {mine.length > 0 && (
        <>
          <p className="mb-3 mt-8 text-xs font-medium uppercase tracking-wider text-white/40">
            In your vault · {mine.length}
          </p>
          <motion.div
            layout
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            <AnimatePresence mode="popLayout">
              {mine.map((p) =>
                card(
                  p.name,
                  p.color,
                  p.tags,
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveId(p.id);
                      toast("Active palette", p.name);
                    }}
                    className="shrink-0 rounded-full px-3 py-1.5 text-xs transition hover:-translate-y-0.5"
                    style={p.id === activeId ? violet : glass}
                  >
                    {p.id === activeId ? "Active" : "Use"}
                  </button>,
                  "mine-" + p.id,
                  () =>
                    setSelected({
                      name: p.name,
                      color: p.color,
                      tags: p.tags,
                      description: p.description,
                      source: p.source || "Your vault",
                      actionLabel:
                        p.id === activeId ? "Active palette" : "Use palette",
                      actionDone: p.id === activeId,
                      onAction: () => {
                        setActiveId(p.id);
                        toast("Active palette", p.name);
                      },
                    }),
                ),
              )}
            </AnimatePresence>
          </motion.div>
        </>
      )}

      <p className="mb-3 mt-8 text-xs font-medium uppercase tracking-wider text-white/40">
        Discover · {discover.length}
      </p>

      {discover.length === 0 && mine.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-3xl px-6 py-16 text-center"
          style={glass}
        >
          <p className="text-lg font-semibold">Nothing matches “{query}”</p>
          <p className="mt-1 text-sm text-white/50">
            Try a mood like neon or pastel, or part of a hex code.
          </p>
          <button
            onClick={() => {
              setQuery("");
              setMood("all");
            }}
            className="mt-5 rounded-full px-5 py-2.5 text-sm transition hover:-translate-y-0.5"
            style={violet}
          >
            Clear search
          </button>
        </motion.div>
      ) : (
        <motion.div
          layout
          className="grid gap-4 pb-6 sm:grid-cols-2 xl:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {discover.map((c) =>
              card(
                c.name,
                c.color,
                c.tags,
                inVault(c) ? (
                  <span
                    className="flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs text-emerald-300"
                    style={glass}
                  >
                    <Check size={13} /> In vault
                  </span>
                ) : (
                  <motion.button
                    whileTap={{ scale: 0.92 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      addToVault(c);
                    }}
                    className="flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs transition hover:-translate-y-0.5"
                    style={violet}
                  >
                    <Plus size={13} /> Add
                  </motion.button>
                ),
                "cur-" + c.name,
                () =>
                  setSelected({
                    name: c.name,
                    color: c.color,
                    tags: c.tags,
                    source: "Curated",
                    actionLabel: inVault(c) ? "In vault" : "Add to vault",
                    actionDone: inVault(c),
                    onAction: () => addToVault(c),
                  }),
              ),
            )}
          </AnimatePresence>
        </motion.div>
      )}

      <AnimatePresence>
        {selected && (
          <PaletteDetailModal
            palette={selected}
            onClose={() => setSelected(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}