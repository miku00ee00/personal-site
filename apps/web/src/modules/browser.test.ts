import { ServerBlockNoteEditor } from "@blocknote/server-util";
import { afterEach, expect, test, vi } from "vitest";

import {
  getDocument,
  getWindow,
  isBrowser,
  onDocumentEvent,
  onWindowEvent,
  storage,
} from "./browser";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("DOM access and subscriptions require their target", () => {
  expect(isBrowser()).toBe(false);
  expect(getWindow).toThrow();
  expect(getDocument).toThrow();
  expect(() => onWindowEvent("resize", vi.fn())).toThrow("window");
  expect(() => onDocumentEvent("click", vi.fn())).toThrow("document");
  expect(() => storage.getItem("theme")).toThrow("window");
  expect(() => storage.subscribe("theme", vi.fn())).toThrow("window");
});

test("storage failures do not interrupt in-memory preferences", () => {
  const blocked = () => {
    throw new Error("Storage blocked");
  };
  for (const target of [
    {
      get localStorage() {
        return blocked();
      },
    },
    {
      localStorage: { getItem: blocked, setItem: blocked, removeItem: blocked },
    },
  ]) {
    vi.stubGlobal("window", target);
    storage.setItem("theme", "dark");
    expect(storage.getItem("theme")).toBeNull();
    storage.removeItem("theme");
  }
});

test("listeners detach from the original DOM, including capture listeners", async () => {
  const resize = vi.fn();
  const click = vi.fn();
  const unsubscribe = await ServerBlockNoteEditor.create()._withJSDOM(
    async () => {
      const view = getWindow();
      const page = getDocument();
      const offResize = onWindowEvent("resize", resize);
      const offClick = onDocumentEvent("click", click, { capture: true });
      const dispatch = () => {
        view.dispatchEvent(new view.Event("resize"));
        page.body.click();
      };
      dispatch();
      return () => {
        offResize();
        offClick();
        dispatch();
      };
    },
  );
  unsubscribe();
  expect(resize).toHaveBeenCalledTimes(1);
  expect(click).toHaveBeenCalledTimes(1);
});
