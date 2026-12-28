import { clamp } from "es-toolkit";
import { useLayoutEffect, useRef, useState } from "react";

import { lockScrolling } from "#site/browser/scroll-lock.browser";

const MIN_SCALE = 25;
const MAX_SCALE = 300;
const SCALE_STEP = 25;
const VIEWPORT_PADDING = 32;
const CONTROLS_SPACE = 112;
export function useImageDialog() {
  const [scale, setScale] = useState(100);
  const [fitWidth, setFitWidth] = useState<number>();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canZoomOut = scale > MIN_SCALE;
  const canZoomIn = scale < MAX_SCALE;
  const updateScale = (nextScale: number) => {
    setScale(clamp(nextScale, MIN_SCALE, MAX_SCALE));
  };
  const fitImageToViewport = (imageElement: HTMLImageElement) => {
    const view = imageElement.ownerDocument.defaultView;
    if (!view) return;
    const availableWidth = view.innerWidth - VIEWPORT_PADDING;
    const availableHeight =
      view.innerHeight - VIEWPORT_PADDING - CONTROLS_SPACE;
    const widthScale = availableWidth / imageElement.naturalWidth;
    const heightScale = availableHeight / imageElement.naturalHeight;
    const fittedScale = Math.min(widthScale, heightScale, 1) * 100;
    setFitWidth(
      Math.max(1, Math.floor(imageElement.naturalWidth * (fittedScale / 100))),
    );
    setScale(100);
  };
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const unlock = lockScrolling(dialog.ownerDocument.body);
    dialog.showModal();
    return () => {
      dialog.close();
      unlock();
    };
  }, []);
  return {
    scale,
    fitWidth,
    dialogRef,
    canZoomOut,
    canZoomIn,
    updateScale,
    fitImageToViewport,
    scaleStep: SCALE_STEP,
  };
}
