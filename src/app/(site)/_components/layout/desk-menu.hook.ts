import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";

import { media } from "#design/tokens.stylex";

const queryString = media.phone.replace("@media ", "");

type Panel = "navigation" | "music";

export function useDeskMenu(pathname: string) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const open = panel === "navigation";
  const musicTrigger = useRef<HTMLButtonElement>(null);
  const [phone, setPhone] = useState(false);
  const focusFirst = useRef<Panel | null>(null);
  const openedByHover = useRef<Panel | null>(null);
  const root = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancelClose = () => clearTimeout(timer.current);
  const close = () => {
    cancelClose();
    openedByHover.current = null;
    setPanel(null);
  };

  useEffect(() => {
    setPanel(null);
    clearTimeout(timer.current);
  }, [pathname]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    const query = matchMedia(queryString);
    const update = () => {
      setPhone(query.matches);
      setPanel(null);
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (pathname !== "/") return;
    const wide = matchMedia(media.deskWide.replace("@media ", ""));
    const closeOnWide = () => {
      if (wide.matches) setPanel(null);
    };
    wide.addEventListener("change", closeOnWide);
    return () => wide.removeEventListener("change", closeOnWide);
  }, [pathname]);
  const focusControl = (target: Panel) => {
    const selector =
      target === "navigation"
        ? "#desk-navigation a"
        : "#nav-record-panel button";
    root.current?.querySelector<HTMLElement>(selector)?.focus();
  };
  useEffect(() => {
    if (!panel || focusFirst.current !== panel) return;
    focusFirst.current = null;
    const frame = requestAnimationFrame(() => focusControl(panel));
    return () => cancelAnimationFrame(frame);
  }, [panel]);
  useEffect(() => {
    if (!panel) return;
    const outside = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setPanel(null);
    };
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setPanel(null);
      (panel === "music" ? musicTrigger : trigger).current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [panel]);

  const enter = (target: Panel, event: PointerEvent<HTMLElement>) => {
    cancelClose();
    if (event.pointerType !== "mouse" || !matchMedia("(hover: hover)").matches)
      return;
    if (target === "navigation" && !phone) {
      setPanel(null);
      return;
    }
    if (target !== panel) {
      openedByHover.current = target;
      setPanel(target);
    }
  };
  const leave = () => {
    cancelClose();
    if (panel && !root.current?.querySelector(":focus-visible"))
      timer.current = setTimeout(() => setPanel(null), 160);
  };
  const blur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) close();
  };
  const keyDown = (target: Panel, event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowDown") return;
    event.preventDefault();
    if (panel === target) focusControl(target);
    else {
      focusFirst.current = target;
      setPanel(target);
    }
  };
  const toggle = (target: Panel, event: MouseEvent<HTMLButtonElement>) => {
    cancelClose();
    // A click immediately following hover keeps the newly opened controls available.
    if (
      event.detail > 0 &&
      openedByHover.current === target &&
      panel === target
    )
      setPanel(target);
    else setPanel(panel === target ? null : target);
    openedByHover.current = null;
  };
  return {
    open,
    musicOpen: panel === "music",
    musicTrigger,
    toggle,
    hidden: phone && !open,
    root,
    trigger,
    enter,
    leave,
    blur,
    keyDown,
    close,
    cancelClose,
  };
}
