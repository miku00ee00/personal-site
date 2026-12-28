import { clamp } from "es-toolkit";
import { useMotionValue } from "framer-motion";
import type Lenis from "lenis";
import { useEffect, useRef, useState } from "react";

import { getWindow, getDocument, onWindowEvent } from "#modules/browser";

export function usePageScroll(locked: boolean, homepage: boolean) {
  const instance = useRef<Lenis | null>(null);
  const lock = useRef(locked);
  const progress = useMotionValue(0);
  const [scrollable, setScrollable] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (homepage) return;
    let cancelled = false;
    const configure = async () => {
      const { default: Lenis } = await import("lenis");
      if (cancelled) return;
      const lenis = new Lenis({
        autoRaf: true,
        lerp: 0.12,
        smoothWheel: true,
        syncTouch: false,
        anchors: true,
        stopInertiaOnNavigate: true,
      });
      instance.current = lenis;
      if (lock.current) lenis.stop();
    };
    void configure().catch(() => {
      // Native scrolling remains available if the optional chunk fails.
    });
    return () => {
      cancelled = true;
      instance.current?.destroy();
      instance.current = null;
    };
  }, [homepage]);

  useEffect(() => {
    lock.current = locked;
    if (locked) instance.current?.stop();
    else instance.current?.start();
  }, [locked]);

  useEffect(() => {
    const page = getDocument();
    let frame = 0;
    const update = () => {
      frame = 0;
      const { scrollY, innerHeight } = getWindow();
      const limit = page.documentElement.scrollHeight - innerHeight;
      setScrollable(limit > 1);
      setScrolled(scrollY > 0);
      progress.set(limit > 1 ? clamp(scrollY / limit, 0, 1) : 0);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(page.body);
    update();
    const offScroll = onWindowEvent("scroll", schedule, { passive: true });
    const offResize = onWindowEvent("resize", schedule);
    return () => {
      observer.disconnect();
      offScroll();
      offResize();
      cancelAnimationFrame(frame);
    };
  }, [progress]);

  return { progress, scrollable, scrolled };
}
