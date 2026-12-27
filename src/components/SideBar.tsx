import {
  Home,
  Search,
  Layers,
  Bookmark,
  History,
  Settings,
  PanelLeft,
  Hexagon,
  MoreVertical,
  Crown,
  FileDown,
} from "lucide-react";
import { RECENT_PALETTES, NAV_ITEMS, type NavId } from "../data/mock";
import { useState } from "react";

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
  export: FileDown,
};

export default function SideBar({
  collapsed,
  active,
  onToggle,
  onNavigate,
}: Props) {
  const labelDelay = collapsed ? "0ms" : "140ms";
  const labelStyle = { transitionDelay: labelDelay } as React.CSSProperties;
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const [exportOver, setExportOver] = useState(false);

  return (
    <aside
      className={`relative z-20 flex h-screen shrink-0 flex-col overflow-hidden ${collapsed ? "w-14" : "w-60"}`}
      style={{
        transition: "width 380ms cubic-bezier(0.22, 1, 0.36, 1)",
        background:
          "linear-gradient(180deg, rgba(52,52,62,0.42) 0%, rgba(32,32,40,0.38) 100%)",
        backdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
        WebkitBackdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
        borderRight: "1px solid rgba(255,255,255,0.14)",
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.18), 12px 0 32px rgba(0,0,0,0.25)",
      }}
    >
      <div className="flex items-center h-14 px-3 shrink-0">
        <button onClick={onToggle} className="flex items-center gap-2 min-w-0">
          <span className="relative grid place-items-center w-8 h-8 shrink-0">
            <Hexagon
              className="w-8 h-8 text-violet-500 fill-violet-500/20"
              strokeWidth={1.5}
            />
            <span className="absolute text-xs font-bold text-white">H</span>
          </span>
          <span
            style={labelStyle}
            className={`text-lg font-bold whitespace-nowrap overflow-hidden transition-[width,opacity] duration-200 ${collapsed ? "w-0 opacity-0" : "w-32 opacity-100"}`}
          >
            HexVault
          </span>
        </button>
        <button
          onClick={onToggle}
          style={labelStyle}
          className={`ml-auto text-zinc-500 hover:text-white hover:bg-white/10 rounded-md shrink-0 overflow-hidden transition-[width,opacity] duration-200 ${collapsed ? "w-0 opacity-0" : "w-7 h-7 grid place-items-center opacity-100"}`}
        >
          <PanelLeft className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-col gap-1 px-2">
        {NAV_ITEMS.map((item) => {
          const Icon = ICONS[item.icon];
          const isActive = active === item.id;
          const isExportOver = item.id === "export" && exportOver;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              title={item.label}
              onDragOver={(e) => {
                if (item.id !== "export") return;
                if (
                  !e.dataTransfer.types.includes(
                    "application/x-hexvault-palette",
                  )
                )
                  return;
                e.preventDefault();
                setExportOver(true);
              }}
              onDragLeave={() => setExportOver(false)}
              onDrop={(e) => {
                if (item.id !== "export") return;
                e.preventDefault();
                setExportOver(false);
                const raw = e.dataTransfer.getData(
                  "application/x-hexvault-palette",
                );
                if (!raw) return;
                localStorage.setItem("hexvault-export-palette", raw);
                window.dispatchEvent(
                  new CustomEvent("hexvault-export-palette", {
                    detail: JSON.parse(raw),
                  }),
                );
                onNavigate("export");
              }}
              className={`flex h-10 shrink-0 items-center rounded-xl px-3 text-sm transition-all duration-200 ${
                isActive || isExportOver
                  ? "text-white"
                  : "text-zinc-300 hover:bg-white/[0.07] hover:text-white"
              }`}
              style={
                isExportOver
                  ? {
                      background:
                        "linear-gradient(135deg, rgba(167,139,250,0.75), rgba(124,58,237,0.55))",
                      backdropFilter: "blur(20px) saturate(180%)",
                      WebkitBackdropFilter: "blur(20px) saturate(180%)",
                      border: "1px solid rgba(255,255,255,0.45)",
                      boxShadow:
                        "inset 0 1px 0 rgba(255,255,255,0.45), 0 0 24px rgba(139,92,246,0.65)",
                      transform: "scale(1.03)",
                    }
                  : isActive
                    ? {
                        background:
                          "linear-gradient(135deg, rgba(139,92,246,0.55), rgba(109,40,217,0.38))",
                        backdropFilter: "blur(20px) saturate(180%)",
                        WebkitBackdropFilter: "blur(20px) saturate(180%)",
                        border: "1px solid rgba(255,255,255,0.28)",
                        boxShadow:
                          "inset 0 1px 0 rgba(255,255,255,0.35), 0 8px 24px rgba(124,58,237,0.35)",
                      }
                    : { border: "1px solid transparent" }
              }
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span
                style={labelStyle}
                className={`whitespace-nowrap overflow-hidden transition-[width,opacity,margin] duration-200 ${collapsed ? "w-0 opacity-0 ml-0" : "w-32 opacity-100 ml-3"}`}
              >
                {isExportOver ? "Drop to export" : item.label}
              </span>
            </button>
          );
        })}
      </div>

      <div
        className={`flex flex-col flex-1 min-h-0 px-2 pt-5 overflow-hidden transition-opacity duration-200 ${collapsed ? "opacity-0" : "opacity-100"}`}
        style={{ transitionDelay: labelDelay }}
      >
        <p className="px-3 pb-2 text-xs text-zinc-500 font-medium whitespace-nowrap">
          History
        </p>
        <div className="flex flex-col gap-0.5 overflow-y-auto">
          {RECENT_PALETTES.map((p) => (
            <button
              key={p.id}
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/5 text-left shrink-0"
            >
              <span className="flex -space-x-1 shrink-0">
                {p.colors.slice(0, 3).map((c) => (
                  <span
                    key={c}
                    className="w-3.5 h-3.5 rounded-full border border-black/40"
                    style={{ background: c }}
                  />
                ))}
              </span>
              <span className="text-sm text-zinc-300 truncate whitespace-nowrap">
                {p.name}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="shrink-0 border-t border-white/5">
        <div
          className={`flex px-3 py-2.5 ${collapsed ? "flex-col items-center gap-1.5" : "flex-row items-center gap-2.5"}`}
        >
          <button className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-fuchsia-500 to-pink-500 text-sm font-bold">
              B
            </span>
            <span
              style={labelStyle}
              className={`min-w-0 whitespace-nowrap overflow-hidden transition-[width,opacity] duration-200 ${collapsed ? "w-0 opacity-0" : "w-32 opacity-100"}`}
            >
              <span className="block truncate text-left text-sm font-medium">
                BûNñY
              </span>
              <span className="block truncate text-left text-xs text-zinc-500">
                blexed@hexvault.dev
              </span>
            </span>
          </button>
          <button
            title="More"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setMenu(menu ? null : { x: r.right, y: r.top });
            }}
            className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white ${collapsed ? "" : "ml-auto"}`}
          >
            <MoreVertical className="h-5 w-5" />
          </button>
        </div>
      </div>

      {menu && (
        <>
          <div className="fixed inset-0 z-[70]" onClick={() => setMenu(null)} />
          <div
            className="fixed z-[71] overflow-hidden rounded-xl p-1.5"
            style={{
              left: menu.x - 210,
              bottom: window.innerHeight - menu.y + 8,
              width: 210,
              background: "rgba(52,52,62,0.42)",
              backdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
              WebkitBackdropFilter:
                "blur(32px) saturate(180%) brightness(1.05)",
              border: "1px solid rgba(255,255,255,0.22)",
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,0.28), 0 16px 40px rgba(0,0,0,0.5)",
            }}
          >
            {[
              { label: "History", Icon: History },
              { label: "Plans", Icon: Crown },
              { label: "Settings", Icon: Settings },
            ].map(({ label, Icon }) => (
              <button
                key={label}
                onClick={() => setMenu(null)}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-white/90 transition hover:bg-white/10 hover:text-white"
              >
                <Icon size={16} className="shrink-0 text-white/60" />
                {label}
              </button>
            ))}
          </div>
        </>
      )}
    </aside>
  );
}
