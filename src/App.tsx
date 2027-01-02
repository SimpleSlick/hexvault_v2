import { useState, useEffect } from "react";
import SideBar from "./components/SideBar";
import type { NavId } from "./data/mock";
import HomePage from "./pages/Homepage";
import ExportFile from "./pages/ExportFile";
import SearchPage from "./pages/searchPage";

export type Palette = {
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

export default function App() {
  const [collapsed, setCollapsed] = useState(false);
  const [active, setActive] = useState<NavId>("home");

  const [palettes, setPalettes] = useState<Palette[]>(() => {
    try {
      const saved = localStorage.getItem("hexvault-palettes");
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) && parsed.length ? parsed : INITIAL;
    } catch {
      return INITIAL;
    }
  });
  const [activeId, setActiveId] = useState<number>(() => {
    const saved = Number(localStorage.getItem("hexvault-active-id"));
    return saved || 2;
  });

  useEffect(() => {
    localStorage.setItem("hexvault-palettes", JSON.stringify(palettes));
  }, [palettes]);

  useEffect(() => {
    localStorage.setItem("hexvault-active-id", String(activeId));
  }, [activeId]);

  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setCollapsed((v) => !v);
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);

  return (
    <div
      className="relative flex h-screen overflow-hidden text-white"
      style={{ background: "#101014" }}
    >
      {/* AMBIENT BACKGROUND - this is what glass blurs */}
      <div className="pointer-events-none absolute inset-0">
        <div
          className="absolute rounded-full"
          style={{
            width: 560,
            height: 560,
            left: -160,
            top: -200,
            background:
              "radial-gradient(circle, rgba(124,58,237,0.42) 0%, transparent 65%)",
            filter: "blur(40px)",
          }}
        />
        <div
          className="absolute rounded-full"
          style={{
            width: 520,
            height: 520,
            right: -120,
            top: -160,
            background:
              "radial-gradient(circle, rgba(37,99,235,0.34) 0%, transparent 65%)",
            filter: "blur(40px)",
          }}
        />
        <div
          className="absolute rounded-full"
          style={{
            width: 480,
            height: 480,
            left: "38%",
            bottom: -260,
            background:
              "radial-gradient(circle, rgba(219,39,119,0.20) 0%, transparent 65%)",
            filter: "blur(50px)",
          }}
        />
        <div
          className="absolute rounded-full"
          style={{
            width: 380,
            height: 380,
            right: "18%",
            bottom: -180,
            background:
              "radial-gradient(circle, rgba(20,184,166,0.16) 0%, transparent 65%)",
            filter: "blur(50px)",
          }}
        />
      </div>

      <SideBar
        collapsed={collapsed}
        active={active}
        onToggle={() => setCollapsed((v) => !v)}
        onNavigate={setActive}
      />

      <main className="relative z-10 flex-1 overflow-y-auto">
        {active === "home" ? (
          <HomePage
            palettes={palettes}
            setPalettes={setPalettes}
            activeId={activeId}
            setActiveId={setActiveId}
          />
        ) : active === "export" ? (
          <ExportFile
            palettes={palettes}
            activeId={activeId}
            setActiveId={setActiveId}
          />
        ) : active === "search" ? (
          <SearchPage
            palettes={palettes}
            setPalettes={setPalettes}
            activeId={activeId}
            setActiveId={setActiveId}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-white/40">
            {active} page - coming soon
          </div>
        )}
      </main>
    </div>
  );
}
