import { useState, useEffect } from "react";
import SideBar from "./components/SideBar";
import type { NavId } from "./data/mock";
import HomePage from "./pages/Homepage";
import ExportFile from "./pages/ExportFile";

export default function App() {
  const [collapsed, setCollapsed] = useState(false);
  const [active, setActive] = useState<NavId>("home");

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
        {active === "home" ? <HomePage /> 
        : active === "export" ? <ExportFile />
        : (
          <div className="flex h-full items-center justify-center text-white/40">
            {active} page - coming soon
          </div>
        )}
      </main>
    </div>
  );
}
