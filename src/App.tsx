import { useState, useEffect } from "react";
import SideBar from "./components/SideBar";

import type { NavId } from "./data/mock";
import HomePage from "./components/Homepage";

export default function App(){
  const [collapsed, setCollapsed] = useState(false);
  const [active, setActive] = useState<NavId>("home");

  // cntrl + B to toggle
  useEffect(() => {
    const fn = (e: KeyboardEvent) =>{
      if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() == "b"){
        e.preventDefault();
        setCollapsed((v) => !v);
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [])

  return(
    <div className="flex h-screen bg-[#0b0b10] text-white overflow-hidden">
      <SideBar 
      collapsed={collapsed}
        active={active}
        onToggle={() => setCollapsed((v) => !v)}
        onNavigate={setActive}
      />

      <main className="flex-1 overflow-y-auto">
        {active === "home" ? (
          <HomePage />
        ) : (
          <div className="flex h-full items-center justify-center text-white/40">
            {active} page - coming soon
          </div>
        )}
      </main>
    </div>
  )
}