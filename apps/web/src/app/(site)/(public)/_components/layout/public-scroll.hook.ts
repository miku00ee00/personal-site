import { clamp } from "es-toolkit";
import { useMotionValue } from "framer-motion";
import type Lenis from "lenis";
import { useEffect, useRef, useState } from "react";

export function usePublicScroll(locked: boolean, homepage: boolean) {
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
    let frame = 0;
    const update = () => {
      frame = 0;
      const limit = document.documentElement.scrollHeight - window.innerHeight;
      setScrollable(limit > 1);
      setScrolled(window.scrollY > 0);
      progress.set(limit > 1 ? clamp(window.scrollY / limit, 0, 1) : 0);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [progress]);

  return { progress, scrollable, scrolled };
}
