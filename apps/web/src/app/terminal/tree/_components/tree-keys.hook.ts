import { useStore } from "jotai";
import { useLayoutEffect, useRef } from "react";

import { paths } from "#lib/shared/terminal/location.helper";
import { selectedRowAtom, scrollTopAtom } from "#terminal/atoms/tree.atom";
import type { FileNode } from "#terminal/helpers/files.helper";
import { useShortcuts } from "#terminal/hooks/shortcuts.hook";

const nearest = {
  block: "nearest",
  inline: "nearest",
  container: "nearest",
} as const;

type Controls = Readonly<{
  expanded: readonly string[];
  items: readonly FileNode[];
  open: (file: FileNode) => void;
  shell: () => void;
  help: () => void;
  back?: () => void;
}>;

export const useTreeKeys = (
  keys: readonly string[],
  { expanded, items, open, shell, help, back }: Controls,
) => {
  const store = useStore();
  const nav = useRef<HTMLElement>(null);
  const controls = useRef(new Map<string, HTMLElement>());
  const register = (key: string) => (el: HTMLElement | null) => {
    if (!el) return;
    controls.current.set(key, el);
    return () => {
      controls.current.delete(key);
    };
  };
  const select = (key: string) => store.set(selectedRowAtom, key);
  const selected = () => store.get(selectedRowAtom);
  const focus = (key: string) => {
    const target = controls.current.get(key);
    if (!target) return;
    target.focus({ preventScroll: true });
    target.scrollIntoView(nearest);
  };

  useLayoutEffect(() => {
    const element = nav.current;
    if (!element) return;
    element.scrollTop = store.get(scrollTopAtom);
    return () => {
      store.set(scrollTopAtom, element.scrollTop);
    };
  }, [store]);
  useLayoutEffect(() => {
    if (document.activeElement !== document.body) return;
    const key = store.get(selectedRowAtom);
    focus(keys.includes(key) ? key : (expanded.at(-1) ?? paths.readme));
  }, [store, keys, expanded]);

  const move = (offset: number) => {
    const key = keys[keys.indexOf(selected()) + offset];
    if (key) focus(key);
  };
  const next = () => move(1);
  const previous = () => move(-1);
  const first = () => focus(keys[0]);
  const last = () => focus(keys[keys.length - 1]);
  const toggle = (key: string) => {
    const folder = items.find((item) => item.key === key);
    if (folder?.kind === "directory") open(folder);
  };
  const left = (event: KeyboardEvent) => {
    const key = selected();
    const parent = key === "more" ? "guestbook" : key.split("/")[0];
    if (expanded.includes(key)) toggle(key);
    else if (parent && parent !== key) focus(parent);
    else if (event.key === "Escape") back?.();
  };
  const right = (event: KeyboardEvent) => {
    const key = selected();
    const child = keys.at(keys.indexOf(key) + 1);
    if (expanded.includes(key)) {
      if (child?.startsWith(`${key}/`)) focus(child);
    } else if (!event.repeat) toggle(key);
  };
  useShortcuts({
    ArrowDown: next,
    j: next,
    ArrowUp: previous,
    k: previous,
    Home: first,
    g: first,
    End: last,
    G: last,
    ArrowLeft: left,
    h: left,
    Escape: left,
    ArrowRight: right,
    l: right,
    ":": shell,
    "?": help,
    Enter: (event) => {
      if (
        event.target instanceof HTMLElement &&
        event.target.closest("button,a")
      )
        return false;
      controls.current.get(selected())?.click();
    },
  });
  return { nav, register, select };
};
