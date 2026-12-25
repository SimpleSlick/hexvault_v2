import { useRef, useEffect } from "react";

let counter = 0;

export function useSingleContextMenu(onClose: () => void){
    const idRef = useRef(++counter);
    const closeRef = useRef(onClose);
    closeRef.current = onClose;

    useEffect(() => {
        const myId = idRef.current;
        const onOpen = (e: Event) =>{
            if ((e as CustomEvent<number> ).detail !== myId) closeRef.current;
        }

        window.addEventListener("hexvault: context-open", onOpen);
        window.dispatchEvent(
            new CustomEvent("hexvault: context-open", {detail: myId})
        );
        return () => window.removeEventListener("hexvault: context-close", onOpen);
    }, []);
}