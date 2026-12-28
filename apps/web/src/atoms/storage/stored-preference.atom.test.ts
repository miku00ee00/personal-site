import { ServerBlockNoteEditor } from "@blocknote/server-util";
import { createStore } from "jotai";
import { RESET } from "jotai/utils";
import { expect, test, vi } from "vitest";
import { z } from "zod";

import { getWindow, storage } from "#modules/browser";

import { createStoredPreferenceAtom } from "./stored-preference.atom";

test("SSR keeps preferences in the current store", () => {
  const lamp = createStoredPreferenceAtom("lamp", true, z.boolean());
  const store = createStore();
  const unsubscribe = store.sub(lamp, vi.fn());
  store.set(lamp, false);
  expect(store.get(lamp)).toBe(false);
  expect(createStore().get(lamp)).toBe(true);
  store.set(lamp, RESET);
  expect(store.get(lamp)).toBe(true);
  unsubscribe();
});

test("preferences validate other tabs' changes, including clear and removal", async () => {
  await ServerBlockNoteEditor.create()._withJSDOM(async () => {
    const lamp = createStoredPreferenceAtom("lamp", true, z.boolean());
    const view = getWindow();
    const store = createStore();
    storage.setItem("lamp", "false");
    const unsubscribe = store.sub(lamp, vi.fn());
    const change = (
      key: string | null,
      newValue: string | null,
      storageArea = view.localStorage,
    ) =>
      view.dispatchEvent(
        new view.StorageEvent("storage", { key, newValue, storageArea }),
      );
    expect(store.get(lamp)).toBe(false);
    change("other", "true");
    change("lamp", "true", view.sessionStorage);
    expect(store.get(lamp)).toBe(false);
    for (const value of ["invalid", "42", null]) {
      change("lamp", value);
      expect(store.get(lamp)).toBe(true);
      change("lamp", "false");
      expect(store.get(lamp)).toBe(false);
    }
    change(null, null);
    expect(store.get(lamp)).toBe(true);
    store.set(lamp, false);
    expect(storage.getItem("lamp")).toBe("false");
    store.set(lamp, RESET);
    expect(storage.getItem("lamp")).toBeNull();
    unsubscribe();
    change("lamp", "false");
    expect(store.get(lamp)).toBe(true);
  });
});
