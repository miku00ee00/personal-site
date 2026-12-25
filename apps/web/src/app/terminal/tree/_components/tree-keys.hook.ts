import { useStore } from "jotai";
import { useLayoutEffect, type RefObject } from "react";

import { paths } from "#lib/shared/terminal/location.helper";
import { selectedRowAtom, scrollTopAtom } from "#terminal/atoms/tree.atom";

type Controls = Readonly<{
  expanded: readonly string[];
  shell: () => void;
  help: () => void;
  back?: () => void;
}>;

// Refresh the visible row index when the tree changes, never on key repeat.
export const useTreeKeys = (
  root: RefObject<HTMLDivElement | null>,
  { expanded, shell, help, back }: Controls,
) => {
  const store = useStore();
  useLayoutEffect(() => {
    const nav = root.current?.querySelector("nav");
    if (!nav) return;
    nav.scrollTop = store.get(scrollTopAtom);
    return () => {
      store.set(scrollTopAtom, nav.scrollTop);
    };
  }, [root, store]);
  useLayoutEffect(() => {
    const element = root.current;
    const nav = element?.querySelector("nav");
    if (!element || !nav) return;
    const rows = new Map<string, HTMLElement>();
    for (const row of nav.querySelectorAll<HTMLElement>("[data-tree-row]")) {
      const control = row.querySelector<HTMLElement>(
        "button:enabled:not([data-like]), a",
      );
      if (control && row.dataset.file) rows.set(row.dataset.file, control);
    }
    const keys = [...rows.keys()];
    const index = new Map(keys.map((key, i) => [key, i]));
    const focus = (key: string) => {
      const target = rows.get(key);
      if (!target) return;
      store.set(selectedRowAtom, key);
      target.focus({ preventScroll: true });
      const bounds = nav.getBoundingClientRect();
      const row = target.getBoundingClientRect();
      if (row.bottom > bounds.bottom)
        nav.scrollTop += row.bottom - bounds.bottom;
      else if (row.top < bounds.top) nav.scrollTop -= bounds.top - row.top;
    };
    const remember = (event: FocusEvent) => {
      if (!(event.target instanceof HTMLElement)) return;
      const key =
        event.target.closest<HTMLElement>("[data-tree-row]")?.dataset.file;
      if (key) store.set(selectedRowAtom, key);
    };
    const handle = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        !element.getClientRects().length
      )
        return;
      const key = store.get(selectedRowAtom);
      const pos = index.get(key) ?? 0;
      const target = rows.get(key);
      const parent = key === "more" ? "guestbook" : key.split("/")[0];
      switch (event.key) {
        case "j":
        case "ArrowDown":
          focus(keys[Math.min(pos + 1, keys.length - 1)]);
          break;
        case "k":
        case "ArrowUp":
          focus(keys[Math.max(0, pos - 1)]);
          break;
        case "Home":
        case "g":
          focus(keys[0]);
          break;
        case "End":
        case "G":
          focus(keys[keys.length - 1]);
          break;
        case "h":
        case "ArrowLeft":
        case "Escape":
          if (expanded.includes(key)) target?.click();
          else if (parent && parent !== key) focus(parent);
          else if (event.key === "Escape") back?.();
          break;
        case "l":
        case "ArrowRight":
          if (target?.ariaExpanded === "false" && !event.repeat) target.click();
          else if (
            target?.ariaExpanded === "true" &&
            keys[pos + 1]?.startsWith(`${key}/`)
          )
            focus(keys[pos + 1]);
          break;
        case ":":
          shell();
          break;
        case "?":
          help();
          break;
        case "Enter":
          if (
            event.target instanceof HTMLElement &&
            event.target.closest("button,a")
          )
            return;
          target?.click();
          break;
        default:
          return;
      }
      event.preventDefault();
    };
    nav.addEventListener("focusin", remember);
    window.addEventListener("keydown", handle);
    if (!element.contains(document.activeElement)) {
      const selected = store.get(selectedRowAtom);
      focus(rows.has(selected) ? selected : (expanded.at(-1) ?? paths.readme));
    }
    return () => {
      nav.removeEventListener("focusin", remember);
      window.removeEventListener("keydown", handle);
    };
  }, [root, store, expanded, shell, help, back]);
};
