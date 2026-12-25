import { useEffect, useRef } from "react";

let counter = 0;

export function useSingleContextMenu(onClose: () => void) {
  const idRef = useRef(0);
  if (idRef.current === 0) idRef.current = ++counter;
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const myId = idRef.current;

    const onOpen = (e: Event) => {
      if ((e as CustomEvent<number>).detail !== myId) closeRef.current();
    };
    const onContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-context-menu]")) closeRef.current();
    };

    window.addEventListener("hexvault:context-open", onOpen);
    window.addEventListener("contextmenu", onContextMenu, true);
    window.dispatchEvent(
      new CustomEvent("hexvault:context-open", { detail: myId }),
    );
    return () => {
      window.removeEventListener("hexvault:context-open", onOpen);
      window.removeEventListener("contextmenu", onContextMenu, true);
    };
  }, []);
}
