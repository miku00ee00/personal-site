import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { getWindow } from "#modules/browser";
import { tabletQuery } from "#site/design/index";

import { deskWideQuery } from "../../_design/layout.stylex";

type Panel = "navigation" | "music" | "appearance";

export function useMenu(pathname: string) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const open = panel === "navigation";
  const musicTrigger = useRef<HTMLButtonElement>(null);
  const appearanceTrigger = useRef<HTMLButtonElement>(null);
  const [collapsed, setCollapsed] = useState(false);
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
    const query = getWindow().matchMedia(tabletQuery);
    const update = () => {
      setCollapsed(query.matches);
      setPanel(null);
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (pathname !== "/") return;
    const wide = getWindow().matchMedia(deskWideQuery);
    const closeOnWide = () => {
      if (wide.matches) setPanel(null);
    };
    wide.addEventListener("change", closeOnWide);
    return () => wide.removeEventListener("change", closeOnWide);
  }, [pathname]);
  const focusControl = (target: Panel) => {
    const selector = {
      navigation: "#public-navigation a",
      music: "#nav-record-panel button",
      appearance: "#appearance-panel button[aria-pressed=true]",
    }[target];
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
    const page = root.current?.ownerDocument;
    if (!page) return;
    const outside = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !root.current?.contains(event.target)
      ) {
        clearTimeout(timer.current);
        setPanel(null);
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      clearTimeout(timer.current);
      const triggers = {
        navigation: trigger,
        music: musicTrigger,
        appearance: appearanceTrigger,
      };
      triggers[panel].current?.focus();
      setPanel(null);
    };
    page.addEventListener("pointerdown", outside);
    page.addEventListener("keydown", escape);
    return () => {
      page.removeEventListener("pointerdown", outside);
      page.removeEventListener("keydown", escape);
    };
  }, [panel]);

  const enter = (target: Panel, event: ReactPointerEvent<HTMLElement>) => {
    cancelClose();
    if (
      event.pointerType !== "mouse" ||
      !getWindow().matchMedia("(hover: hover)").matches
    )
      return;
    if (target === panel) return;
    const next = target === "navigation" && !collapsed ? null : target;
    const reveal = () => {
      openedByHover.current = next;
      setPanel(next);
    };
    // A diagonal path from the theme button to its controls crosses the links.
    if (panel === "appearance") timer.current = setTimeout(reveal, 400);
    else reveal();
  };
  const leave = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    cancelClose();
    if (!panel || root.current?.querySelector(":focus-visible")) return;
    // Theme snapshots temporarily redirect pointer events to the document root.
    const snapshot =
      event.nativeEvent.relatedTarget ===
      event.currentTarget.ownerDocument.documentElement;
    timer.current = setTimeout(close, snapshot ? 550 : 160);
  };
  const blur = (event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget;
    if (
      !event.currentTarget.contains(next) ||
      (panel === "appearance" &&
        next !== appearanceTrigger.current &&
        !next?.closest("#appearance-panel"))
    )
      close();
  };
  const keyDown = (
    target: Panel,
    event: ReactKeyboardEvent<HTMLButtonElement>,
  ) => {
    if (event.key !== "ArrowDown") return;
    cancelClose();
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
    expanded: panel !== null,
    appearanceOpen: panel === "appearance",
    appearanceTrigger,
    focusAppearance: (event: FocusEvent<HTMLButtonElement>) => {
      if (event.currentTarget.matches(":focus-visible")) setPanel("appearance");
    },
    musicOpen: panel === "music",
    musicTrigger,
    toggle,
    hidden: collapsed && !open,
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
