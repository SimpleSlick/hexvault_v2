import { useEffect } from "react";
import { motion, type Variants } from "framer-motion";
import { X, Copy, Plus, Check } from "lucide-react";
import { toast } from "./Toast";

export type DetailPalette = {
  name: string;
  color: string[];
  tags: string[];
  description?: string;
  source?: string;
  actionLabel?: string;
  actionDone?: boolean;
  onAction?: () => void;
};

const glass: React.CSSProperties = {
  background:
    "linear-gradient(160deg, rgba(255,255,255,0.10), rgba(52,52,62,0.46) 55%, rgba(40,40,50,0.42))",
  backdropFilter: "blur(36px) saturate(180%) brightness(1.06)",
  WebkitBackdropFilter: "blur(36px) saturate(180%) brightness(1.06)",
  border: "1px solid rgba(255,255,255,0.24)",
  boxShadow:
    "inset 0 1px 0 rgba(255,255,255,0.30), 0 32px 80px rgba(0,0,0,0.55)",
};
const violet: React.CSSProperties = {
  background:
    "linear-gradient(135deg, rgba(139,92,246,0.62), rgba(109,40,217,0.44))",
  backdropFilter: "blur(20px) saturate(180%)",
  WebkitBackdropFilter: "blur(20px) saturate(180%)",
  border: "1px solid rgba(255,255,255,0.32)",
  boxShadow:
    "inset 0 1px 0 rgba(255,255,255,0.36), 0 12px 32px rgba(124,58,237,0.42)",
};

const EASE = [0.22, 1, 0.36, 1] as const;

const container: Variants = {
  hidden: { opacity: 0, y: 28, scale: 0.965 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.55,
      ease: EASE,
      staggerChildren: 0.055,
      delayChildren: 0.08,
    },
  },
  exit: {
    opacity: 0,
    y: 18,
    scale: 0.975,
    transition: { duration: 0.28, ease: [0.55, 0, 1, 0.45] },
  },
};
const item: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};
const strip: Variants = {
  hidden: { opacity: 0, scaleY: 0.55, y: 14 },
  show: {
    opacity: 1,
    scaleY: 1,
    y: 0,
    transition: { duration: 0.6, ease: EASE },
  },
};

function rgb(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function hsl(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return `0° 0% ${Math.round(l * 100)}%`;
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return `${Math.round(h)}° ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export default function PaletteDetailModal({
  palette,
  onClose,
}: {
  palette: DetailPalette;
  onClose: () => void;
}) {
  useEffect(() => {
    const fn = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [onClose]);

  const copy = async (hex: string) => {
    await navigator.clipboard.writeText(hex);
    toast("Color copied", hex);
  };
  const copyAll = async () => {
    await navigator.clipboard.writeText(palette.color.join(", "));
    toast("Palette copied", palette.name);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{
        background: "rgba(8,8,12,0.55)",
        backdropFilter: "blur(14px) saturate(140%)",
        WebkitBackdropFilter: "blur(14px) saturate(140%)",
      }}
    >
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        exit="exit"
        onClick={(e) => e.stopPropagation()}
        className="w-full overflow-y-auto p-5 text-white [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{
          ...glass,
          maxWidth: 620,
          maxHeight: "88vh",
          borderRadius: 32,
          willChange: "transform, opacity",
        }}
      >
        {/* header */}
        <motion.div variants={item} className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">{palette.name}</h2>
            <p className="mt-0.5 text-sm text-white/50">
              {palette.color.length} colors
              {palette.source ? " · " + palette.source : ""}
            </p>
          </div>
          <motion.button
            whileHover={{ rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            transition={{ duration: 0.35, ease: EASE }}
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/70 hover:text-white"
            style={{
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.22)",
            }}
          >
            <X size={16} />
          </motion.button>
        </motion.div>

        {palette.description && (
          <motion.p variants={item} className="mt-3 text-sm leading-relaxed text-white/65">
            {palette.description}
          </motion.p>
        )}

        {/* strips */}
        <motion.div
          variants={item}
          className="mt-4 flex overflow-hidden"
          style={{ height: 170, gap: 5, padding: 5, borderRadius: 26, ...glass }}
        >
          {palette.color.map((c, i) => (
            <motion.button
              key={c + i}
              variants={strip}
              onClick={() => copy(c)}
              title={"Copy " + c}
              className="group relative flex-1 overflow-hidden hover:flex-[2.4]"
              style={{
                background: c,
                borderRadius: 20,
                transformOrigin: "bottom",
                transition: "flex-grow 0.6s cubic-bezier(0.22,1,0.36,1)",
                willChange: "transform, opacity",
              }}
            >
              <span
                className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(8px)", fontSize: 11 }}
              >
                {c}
              </span>
            </motion.button>
          ))}
        </motion.div>

        {/* tags */}
        {palette.tags.length > 0 && (
          <motion.div variants={item} className="mt-4 flex flex-wrap gap-2">
            {palette.tags.map((t) => (
              <span
                key={t}
                className="rounded-full px-3 py-1 text-xs capitalize text-white/75"
                style={{
                  background: "rgba(255,255,255,0.07)",
                  border: "1px solid rgba(255,255,255,0.18)",
                }}
              >
                {t}
              </span>
            ))}
          </motion.div>
        )}

        {/* color rows */}
        <div className="mt-4 space-y-2">
          {palette.color.map((c, i) => (
            <motion.button
              key={c + i}
              variants={item}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              transition={{ duration: 0.3, ease: EASE }}
              onClick={() => copy(c)}
              className="group flex w-full items-center gap-3 px-3 py-2.5 text-left"
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.14)",
                borderRadius: 20,
              }}
            >
              <span
                className="h-10 w-10 shrink-0"
                style={{ background: c, borderRadius: 14, boxShadow: `0 6px 18px ${c}66` }}
              />
              <span className="min-w-0 flex-1">
                <span className="block font-mono text-sm font-semibold uppercase">{c}</span>
                <span className="block truncate font-mono text-white/45" style={{ fontSize: 11 }}>
                  rgb({rgb(c).join(", ")}) · hsl({hsl(c)})
                </span>
              </span>
              <Copy size={15} className="shrink-0 text-white/35 transition group-hover:text-white" />
            </motion.button>
          ))}
        </div>

        {/* actions */}
        <motion.div variants={item} className="mt-5 flex gap-3">
          <button
            onClick={copyAll}
            className="flex flex-1 items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white/85 transition duration-300 hover:-translate-y-0.5 hover:text-white"
            style={{ ...glass, borderRadius: 18 }}
          >
            <Copy size={15} /> Copy all
          </button>
          {palette.actionLabel && (
            <button
              disabled={palette.actionDone}
              onClick={() => {
                palette.onAction?.();
                if (!palette.actionDone) onClose();
              }}
              className="flex flex-1 items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium transition duration-300 hover:-translate-y-0.5 disabled:opacity-70"
              style={{ ...violet, borderRadius: 18 }}
            >
              {palette.actionDone ? <Check size={15} /> : <Plus size={15} />}
              {palette.actionLabel}
            </button>
          )}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}