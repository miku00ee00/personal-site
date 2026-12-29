"use client";
import { useEffect, useRef, type ReactNode } from "react";

import {
  activateCodeControl,
  observeCodeOverflow,
  showDiagramError,
} from "./code-controls.browser";

export function CodeControls({ children }: Readonly<{ children: ReactNode }>) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const click = (event: MouseEvent) => {
      void activateCodeControl(event.target);
    };
    const error = (event: Event) => showDiagramError(event.target);
    element.addEventListener("click", click);
    element.addEventListener("error", error, true);
    const stop = element.querySelector('[data-code-action="wrap"]')
      ? observeCodeOverflow(element)
      : undefined;
    for (const image of element.querySelectorAll<HTMLImageElement>(
      "[data-code-diagram] img",
    )) {
      if (image.complete && !image.naturalWidth) showDiagramError(image);
    }
    return () => {
      stop?.();
      element.removeEventListener("click", click);
      element.removeEventListener("error", error, true);
    };
  }, []);
  return (
    <div className="bn-container" ref={root}>
      {children}
    </div>
  );
}
