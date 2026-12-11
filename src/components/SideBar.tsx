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
  return (
    <aside
      className={`h-screen sticky top-0 shrink-0 flex flex-col border-r border-white/10 bg-[#121218] transition-all duration-300 overflow-hidden ${collapsed ? "w-" : "w-"}`}
    >
      {/* Top - Logo */}
      <div
        className={`flex items-center h- px-4 border-b border-white/10 ${collapsed ? "justify-center" : "justify-between"}`}
      >
        <button onClick={onToggle} className="flex items-center gap-3 shrink-0">
          <span className="relative grid place-items-center w-9 h-9">
            <Hexagon
              className="w-9 h-9 text-[#8b5cf6] fill-[#8b5cf6]/20"
              strokeWidth={1.5}
            />
            <span className="absolute text- font-bold text-white">H</span>
          </span>
          {!collapsed && (
            <span className="text- font-bold tracking-tight">
              HexVault
            </span>
          )}
        </button>
        {!collapsed && (
          <button
            onClick={onToggle}
            className="p-2 rounded-lg hover:bg-white/10 text-zinc-400"
          >
            <PanelLeft className="w-5 h-5" />
          </button>
        )}
      </div>

      {collapsed ? (
        <div className="flex flex-1 flex-col items-center gap-2 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = ICONS[item.icon];
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onNavigate(item.id);
                  onToggle();
                }}
                title={item.label}
                className={`w-11 h-11 grid place-items-center rounded-xl transition ${
                  isActive
                    ? "bg-[#5B2EE5] text-white shadow-[0_0_20px_rgba(91,46,229,0.6)]"
                    : "text-zinc-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-5 h-5" />
              </button>
            );
          })}
          {/* Bottom - History / Settings - stays at bottom now because of flex-1 + mt-auto */}
          <div className="mt-auto flex flex-col gap-2 pb-2">
            <button className="w-11 h-11 grid place-items-center rounded-xl text-zinc-400 hover:bg-white/10">
              <History className="w-5 h-5" />
            </button>
            <button className="w-11 h-11 grid place-items-center rounded-xl text-zinc-400 hover:bg-white/10">
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Expanded Nav */}
          <div className="p-3">
            <p className="px-2 pb-2 text- tracking-[0.15em] text-zinc-500 font-semibold">
              NAVIGATION
            </p>
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const Icon = ICONS[item.icon];
                const isActive = active === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text- transition ${
                      isActive
                        ? "bg-[#5B2EE5] text-white"
                        : "text-zinc-300 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <Icon className="w- h-" />
                    <span className="flex-1 text-left font-medium">
                      {item.label}
                    </span>
                    <span className="text-zinc-400">{">"}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent */}
          <div className="px-3 mt-2 flex-1 overflow-y-auto">
            <p className="px-2 pb-2 text- tracking-[0.15em] text-zinc-500 font-semibold">
              RECENT
            </p>
            <div className="flex flex-col gap-1">
              {RECENT_PALETTES.map((p) => (
                <button
                  key={p.id}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/5 text-left"
                >
                  <span className="flex -space-x-1">
                    {p.colors.slice(0, 3).map((c) => (
                      <span
                        key={c}
                        className="w-4 h-4 rounded-full border border-black/40"
                        style={{ background: c }}
                      />
                    ))}
                  </span>
                  <span className="text- text-zinc-300 truncate">
                    {p.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* User */}
          <div className="p-3 border-t border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 grid place-items-center font-bold text-">
              B
            </div>
            <div className="flex-1 min-w-0">
              <p className="text- font-medium truncate">BûNñY</p>
              <p className="text- text-zinc-500 truncate">
                blexed@hexvault.dev
              </p>
            </div>
            <Settings className="w-4 h-4 text-zinc-500" />
          </div>
        </>
      )}
    </aside>
  );
}