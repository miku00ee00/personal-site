import { useStore } from "jotai";
import { useLayoutEffect, useRef } from "react";

import { selectedRowAtom, scrollTopAtom } from "#terminal/atoms/tree.atom";
import type { TreeNode, TreeRow } from "#terminal/helpers/tree.helper";
import { useShortcuts } from "#terminal/hooks/shortcuts.hook";

import type { TreeControls } from "./tree.type";

const nearest = {
  block: "nearest",
  inline: "nearest",
  container: "nearest",
} as const;

export const useTreeKeys = <T extends TreeNode<T>>(
  rows: readonly TreeRow<T>[],
  { initialKey, toggle, shell, help, back }: TreeControls,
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
  const position = () => {
    const key = store.get(selectedRowAtom);
    return rows.findIndex(({ node }) => node.key === key);
  };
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
    const page = nav.current?.ownerDocument;
    if (!page || page.activeElement !== page.body) return;
    const key = store.get(selectedRowAtom);
    focus(controls.current.has(key) ? key : initialKey);
  }, [store, rows, initialKey]);

  const rowAt = (index: number) => (index < 0 ? undefined : rows.at(index));
  const move = (offset: number) => {
    const target = rowAt(position() + offset);
    if (target) focus(target.node.key);
  };
  const next = () => move(1);
  const previous = () => move(-1);
  const first = () => focus(rows[0].node.key);
  const last = () => focus(rows[rows.length - 1].node.key);
  const left = (event: KeyboardEvent) => {
    const row = rowAt(position());
    if (row?.expanded) toggle(row.node.key);
    else if (row?.parentKey) focus(row.parentKey);
    else if (event.key === "Escape") back?.();
  };
  const right = (event: KeyboardEvent) => {
    const index = position();
    const row = rowAt(index);
    if (!row?.node.children) return;
    if (!row.expanded) {
      if (!event.repeat) toggle(row.node.key);
      return;
    }
    const next = rowAt(index + 1);
    if (next?.parentKey === row.node.key) focus(next.node.key);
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
      controls.current.get(store.get(selectedRowAtom))?.click();
    },
  });
  return { nav, register, select };
};
