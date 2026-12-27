import { useEffect, useRef } from "react";

type Handler = { current: () => void };

// open layers, topmost last: Escape closes only that one
const layers: Handler[] = [];

export const useEscape = (onEscape: () => void) => {
  const handler = useRef(onEscape);

  useEffect(() => {
    handler.current = onEscape;
  });

  useEffect(() => {
    layers.push(handler);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && layers.at(-1) === handler) {
        // the layer below must not see this same key press
        e.stopImmediatePropagation();
        handler.current();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      layers.splice(layers.indexOf(handler), 1);
    };
  }, []);
};
