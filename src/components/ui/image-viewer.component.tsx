"use client";
import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";

const ImageDialog = dynamic(() => import("./image-dialog.component"));

export function ImageViewer({ children }: Readonly<{ children: ReactNode }>) {
  const [image, setImage] = useState<{ src: string; alt?: string } | null>(
    null,
  );
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      if (event.target.closest("[data-image-dialog]")) {
        if (!event.target.closest("[data-viewer-control]")) setImage(null);
        return;
      }
      const trigger = event.target.closest<HTMLElement>(
        "[data-viewer-trigger]",
      );
      if (!trigger?.dataset.src) return;
      const { src, alt } = trigger.dataset;
      setImage({ src, alt });
    };
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);
  return (
    <>
      {children}
      {image && <ImageDialog image={image} close={() => setImage(null)} />}
    </>
  );
}
