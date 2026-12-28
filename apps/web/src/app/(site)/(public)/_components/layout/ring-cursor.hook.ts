import { animate, useMotionValue } from "framer-motion";
import { useEffect, type RefObject } from "react";

import { color } from "#site/design/index";

type Mode = "idle" | "hover" | "pressed";
const scales: Record<Mode, number> = {
  idle: 1,
  hover: 1.45,
  pressed: 0.78,
};

export function useRingCursor(ref: RefObject<HTMLDivElement | null>) {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const scale = useMotionValue(1);
  const rippleScale = useMotionValue(1);
  const rippleOpacity = useMotionValue(0);
  useEffect(() => {
    const layer = ref.current;
    const visual = layer?.querySelector<HTMLElement>("[data-ring-visual]");
    if (!layer || !visual) return;
    const page = layer.ownerDocument;
    const view = page.defaultView;
    if (!view) return;
    let visible = false;
    let pressed = false;
    let mode: Mode = "idle";
    let pointer = { x: 0, y: 0 };
    const setMode = (next: Mode) => {
      if (mode === next) return;
      mode = next;
      layer.dataset.ringState = next;
      scale.stop();
      visual.style.borderColor = next === "idle" ? color.text : color.accent;
      void animate(scale, scales[next], {
        type: "spring",
        stiffness: 440,
        damping: 24,
        mass: 0.55,
      });
    };
    const appearance = (target: EventTarget | null) => {
      if (pressed) {
        setMode("pressed");
        return;
      }
      const element = target instanceof Element ? target : null;
      const control = element?.closest(
        "a[href],button,input,textarea,select,[role=button],[role=slider]",
      );
      const enabled =
        control &&
        !control.matches(":disabled,[aria-disabled=true]") &&
        !control.closest("[inert]");
      setMode(enabled ? "hover" : "idle");
    };
    const show = () => {
      if (!layer.matches(":popover-open")) layer.showPopover();
      layer.style.opacity = "1";
      page.documentElement.setAttribute("data-ring-cursor", "");
      visible = true;
    };
    const hide = () => {
      layer.style.opacity = "0";
      visible = false;
      pressed = false;
      setMode("idle");
      rippleOpacity.stop();
      rippleScale.stop();
      rippleOpacity.set(0);
    };
    const mouse = (event: PointerEvent) => {
      if (
        event.pointerType === "mouse" &&
        !(event.target instanceof HTMLIFrameElement)
      )
        return true;
      hide();
      page.documentElement.removeAttribute("data-ring-cursor");
      return false;
    };
    const move = (event: PointerEvent) => {
      if (!mouse(event)) return;
      pointer = { x: event.clientX, y: event.clientY };
      x.set(pointer.x);
      y.set(pointer.y);
      if (!visible) show();
      appearance(event.target);
    };
    const down = (event: PointerEvent) => {
      if (!mouse(event)) return;
      pressed = true;
      appearance(event.target);
    };
    const up = (event: PointerEvent) => {
      if (!mouse(event)) return;
      const released = pressed;
      pressed = false;
      appearance(page.elementFromPoint(event.clientX, event.clientY));
      if (released && visible) {
        rippleScale.stop();
        rippleOpacity.stop();
        rippleScale.set(0.8);
        rippleOpacity.set(0.45);
        void animate(rippleScale, 2.2, { duration: 0.38, ease: "easeOut" });
        void animate(rippleOpacity, 0, { duration: 0.38, ease: "easeOut" });
      }
    };
    const cancel = () => {
      pressed = false;
      appearance(page.elementFromPoint(pointer.x, pointer.y));
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancel();
    };
    const leave = (event: PointerEvent) => {
      if (
        !event.relatedTarget ||
        event.relatedTarget instanceof HTMLIFrameElement
      )
        hide();
    };
    const scroll = () => {
      if (visible) appearance(page.elementFromPoint(pointer.x, pointer.y));
    };
    const raise = (event: Event) => {
      if (
        !visible ||
        event.target === layer ||
        !(event.target instanceof HTMLElement)
      )
        return;
      if (
        !(event.target instanceof HTMLDialogElement) &&
        !event.target.hasAttribute("popover")
      )
        return;
      if (event.target instanceof HTMLDialogElement && event.target.open) {
        hide();
        page.documentElement.removeAttribute("data-ring-cursor");
        return;
      }
      layer.hidePopover();
      show();
    };
    const controller = new AbortController();
    const { signal } = controller;
    const capture = { capture: true, passive: true, signal };
    page.addEventListener("pointermove", move, capture);
    page.addEventListener("pointerdown", down, capture);
    page.addEventListener("pointerup", up, capture);
    page.addEventListener("pointercancel", cancel, { capture: true, signal });
    page.addEventListener("pointerout", leave, capture);
    page.addEventListener("keydown", escape, { signal });
    page.addEventListener("toggle", raise, { capture: true, signal });
    view.addEventListener("scroll", scroll, capture);
    view.addEventListener("blur", hide, { signal });
    return () => {
      controller.abort();
      hide();
      scale.stop();
      page.documentElement.removeAttribute("data-ring-cursor");
    };
  }, [ref, x, y, scale, rippleScale, rippleOpacity]);
  return { x, y, scale, rippleScale, rippleOpacity };
}
