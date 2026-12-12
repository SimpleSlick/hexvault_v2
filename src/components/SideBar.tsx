import {
  Home,
  Search,
  Layers,
  Bookmark,
  History,
  Settings,
  PanelLeft,
  Hexagon,
} from "lucide-react";
import { RECENT_PALETTES, NAV_ITEMS, type NavId } from "../data/mock";

type Props = {
  collapsed: boolean;
  active: NavId;
  onToggle: () => void;
  onNavigate: (id: NavId) => void;
};

const ICONS: Record<string, any> = {
  home: Home,
  search: Search,
  collections: Layers,
  saved: Bookmark,
};

export default function SideBar({
  collapsed,
  active,
  onToggle,
  onNavigate,
}: Props) {
  // Expand = slow + soft, Collapse = fast + snappy - like Meta AI
  // Labels: on collapse fade FIRST (0ms), on expand fade AFTER (140ms) sidebar grows
  const labelDelay = collapsed ? "0ms" : "140ms";
  const labelStyle = { transitionDelay: labelDelay } as React.CSSProperties;

  return (
    <aside
      className={`h-screen shrink-0 flex flex-col bg-zinc-950 border-r border-white/5 overflow-hidden ${
        collapsed ? "w-14" : "w-60"
      }`}
      style={{
        // width animates alone, different curve per direction
        transition: "width 380ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {/* Header - icon NEVER moves, stays left in both states */}
      <div className="flex items-center h-14 px-3 shrink-0">
        <button onClick={onToggle} className="flex items-center gap-2 min-w-0">
          <span className="relative grid place-items-center w-8 h-8 shrink-0">
            <Hexagon className="w-8 h-8 text-violet-500 fill-violet-500/20" strokeWidth={1.5} />
            <span className="absolute text-xs font-bold text-white">H</span>
          </span>
          <span
            style={labelStyle}
            className={`text-lg font-bold whitespace-nowrap overflow-hidden transition-[width,opacity] duration-200 ${
              collapsed ? "w-0 opacity-0" : "w-32 opacity-100"
            }`}
          >
            HexVault
          </span>
        </button>
        <button
          onClick={onToggle}
          style={labelStyle}
          className={`ml-auto text-zinc-500 hover:text-white hover:bg-white/10 rounded-md shrink-0 overflow-hidden transition-[width,opacity] duration-200 ${
            collapsed ? "w-0 opacity-0" : "w-7 h-7 grid place-items-center opacity-100"
          }`}
        >
          <PanelLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Nav - buttons ALWAYS justify-start, icon stays at same x. Only label animates. */}
      <div className="flex flex-col gap-1 px-2">
        {NAV_ITEMS.map((item) => {
          const Icon = ICONS[item.icon];
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              title={item.label}
              className={`flex items-center h-10 rounded-xl text-sm shrink-0 px-3 transition-colors duration-200 ${
                isActive
                  ? "bg-violet-700 text-white"
                  : "text-zinc-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span
                style={labelStyle}
                className={`whitespace-nowrap overflow-hidden transition-[width,opacity,margin] duration-200 ${
                  collapsed ? "w-0 opacity-0 ml-0" : "w-32 opacity-100 ml-3"
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* History - fades, doesn't jump */}
      <div
        className={`flex flex-col flex-1 min-h-0 px-2 pt-5 overflow-hidden transition-opacity duration-200 ${
          collapsed ? "opacity-0" : "opacity-100"
        }`}
        style={{ transitionDelay: labelDelay }}
      >
        <p className="px-3 pb-2 text-xs text-zinc-500 font-medium whitespace-nowrap">History</p>
        <div className="flex flex-col gap-0.5 overflow-y-auto">
          {RECENT_PALETTES.map((p) => (
            <button
              key={p.id}
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/5 text-left shrink-0"
            >
              <span className="flex -space-x-1 shrink-0">
                {p.colors.slice(0, 3).map((c) => (
                  <span key={c} className="w-3.5 h-3.5 rounded-full border border-black/40" style={{ background: c }} />
                ))}
              </span>
              <span className="text-sm text-zinc-300 truncate whitespace-nowrap">{p.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Bottom - ALWAYS rendered, animates height instead of mounting */}
      <div className="shrink-0 border-t border-white/5 overflow-hidden">
        <div
          className={`flex flex-col items-center gap-1 overflow-hidden transition-[max-height,opacity] duration-300 ${
            collapsed ? "max-h-24 opacity-100 py-2" : "max-h-0 opacity-0 py-0"
          }`}
        >
          <button className="w-10 h-10 grid place-items-center rounded-xl text-zinc-400 hover:bg-white/10 hover:text-white">
            <History className="w-5 h-5" />
          </button>
          <button className="w-10 h-10 grid place-items-center rounded-xl text-zinc-400 hover:bg-white/10 hover:text-white">
            <Settings className="w-5 h-5" />
          </button>
        </div>

        <button className="flex items-center gap-2.5 w-full px-3 py-2.5">
          <span className="w-8 h-8 rounded-full bg-gradient-to-br from-fuchsia-500 to-pink-500 grid place-items-center font-bold text-sm shrink-0">
            B
          </span>
          <span
            style={labelStyle}
            className={`min-w-0 whitespace-nowrap overflow-hidden transition-[width,opacity] duration-200 ${
              collapsed ? "w-0 opacity-0" : "w-32 opacity-100"
            }`}
          >
            <span className="block text-sm font-medium truncate text-left">BûNñY</span>
            <span className="block text-xs text-zinc-500 truncate text-left">blexed@hexvault.dev</span>
          </span>
        </button>
      </div>
    </aside>
  );
}