import { clamp } from "es-toolkit";
import { useMotionValue } from "framer-motion";
import type Lenis from "lenis";
import { useEffect, useRef, useState } from "react";

import { motionToken } from "#design/tokens.stylex";

export function useDeskScroll(locked: boolean, homepage: boolean) {
  const instance = useRef<Lenis | null>(null);
  const lock = useRef(locked);
  const progress = useMotionValue(0);
  const [scrollable, setScrollable] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let revision = 0;
    const configure = async () => {
      const request = ++revision;
      instance.current?.destroy();
      instance.current = null;
      if (preference.matches || homepage) return;
      const { default: Lenis } = await import("lenis");
      if (request !== revision) return;
      const lenis = new Lenis({
        autoRaf: true,
        lerp: motionToken.scrollLerp,
        smoothWheel: true,
        syncTouch: false,
        anchors: true,
        stopInertiaOnNavigate: true,
      });
      instance.current = lenis;
      if (lock.current) lenis.stop();
    };
    const update = () => {
      void configure().catch(() => {
        // Native scrolling remains available if the optional chunk fails.
      });
    };
    update();
    preference.addEventListener("change", update);
    return () => {
      revision++;
      preference.removeEventListener("change", update);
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
