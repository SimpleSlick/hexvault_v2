import { useState, useEffect } from "react";
import { Check } from "lucide-react";

type ToastItem = {
  id: number;
  msg: string;
  color?: string;
};

export function toast(msg: string, color?: string) {
  window.dispatchEvent(
    new CustomEvent("hexvault-toast", { detail: { msg, color } }),
  );
}

export default function Toast() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const onToast = (e: Event) => {
      const { msg, color } = (e as CustomEvent).detail;
      const id = Date.now() + Math.random();
      setItems((p) => [...p.slice(-2), { id, msg, color }]);
      setTimeout(() => setItems((p) => p.filter((t) => t.id !== id)), 2400);
    };

    window.addEventListener("hexvault-toast", onToast);
    return () => window.removeEventListener("hexvault-toast", onToast);
  }, []);

  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-[100] flex -translate-x-1/2 flex-col items-center gap-2">
      <style>{`@keyframes toast-in{from{opacity:0;transform:translateY(14px) scale(.96)}to{opacity:1;transform:none}}`}</style>
      {items.map((t) => (
        <div
          key={t.id}
          className="flex items-center gap-2.5 rounded-full py-2 pl-2.5 pr-4 text-white"
          style={{
            animation: "toast-in .28s cubic-bezier(.21,1.02,.73,1)",
            background: "rgba(52,52,62,0.42)",
            backdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
            WebkitBackdropFilter: "blur(32px) saturate(180%) brightness(1.05)",
            border: "1px solid rgba(255,255,255,0.22)",
            boxShadow:
              "inset 0 1px 0 rgba(255,255,255,0.28), 0 16px 40px rgba(0,0,0,0.45)",
            fontSize: 13,
          }}
        >
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.7)]">
            <Check size={12} strokeWidth={3.5} className="text-white" />
          </span>
          {t.color && (
            <span
              className="h-4 w-4 shrink-0 rounded"
              style={{
                background: t.color,
                border: "1px solid rgba(255,255,255,0.35)",
              }}
            />
          )}
          <span className="font-medium">{t.msg}</span>
          {t.color && (
            <span className="font-mono text-white/55">{t.color}</span>
          )}
        </div>
      ))}
    </div>
  );
}
