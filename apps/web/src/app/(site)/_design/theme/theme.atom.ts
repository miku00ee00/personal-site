"use client";
import { atom } from "jotai";

import { getWindow, getDocument, isBrowser, storage } from "#modules/browser";

import { applyThemeChange } from "./theme-transition.browser";
import {
  Theme,
  THEME_STORAGE_KEY,
  THEME_MEDIA_QUERY,
  THEME_ATTRIBUTE,
  THEME_PREFERENCE_ATTRIBUTE,
} from "./theme.const";
import { parseTheme, resolveTheme } from "./theme.helper";
import type { ThemePreference } from "./theme.type";

type ThemeState = Readonly<{
  preference: ThemePreference;
  systemDark: boolean;
}>;
type ThemeUpdate =
  | Readonly<{ type: "initialize"; state: ThemeState }>
  | Readonly<{
      type: "preference";
      preference: ThemePreference;
      persist: boolean;
    }>
  | Readonly<{ type: "system"; systemDark: boolean }>;

export const initialTheme: ThemeState = {
  preference: Theme.SYSTEM,
  systemDark: false,
};
const displayedTheme = atom(initialTheme);
const desiredTheme = atom(initialTheme);

export const themeStateAtom = atom(
  (get) => get(displayedTheme),
  (get, set, update: ThemeUpdate) => {
    const current = get(desiredTheme);
    const next =
      update.type === "initialize"
        ? update.state
        : update.type === "system"
          ? { ...current, systemDark: update.systemDark }
          : { ...current, preference: update.preference };

    set(desiredTheme, next);
    if (!isBrowser()) {
      set(displayedTheme, next);
      return;
    }
    const resolved = resolveTheme(next.preference, next.systemDark);
    const page = getDocument();
    const root = page.documentElement;
    const animate =
      update.type !== "initialize" &&
      root.getAttribute(THEME_ATTRIBUTE) !== resolved;
    applyThemeChange(
      page,
      () => {
        set(displayedTheme, next);
        root.setAttribute(THEME_ATTRIBUTE, resolved);
        root.setAttribute(THEME_PREFERENCE_ATTRIBUTE, next.preference);
      },
      animate,
    );

    if (update.type === "preference" && update.persist)
      storage.setItem(THEME_STORAGE_KEY, next.preference);
  },
);

themeStateAtom.onMount = (update) => {
  if (!isBrowser()) return;
  const media = getWindow().matchMedia(THEME_MEDIA_QUERY);
  const preference = parseTheme(storage.getItem(THEME_STORAGE_KEY));
  update({
    type: "initialize",
    state: { preference, systemDark: media.matches },
  });

  const onSystemChange = (event: MediaQueryListEvent) =>
    update({ type: "system", systemDark: event.matches });
  const unsubscribe = storage.subscribe(THEME_STORAGE_KEY, (value) =>
    update({
      type: "preference",
      preference: parseTheme(value),
      persist: false,
    }),
  );
  media.addEventListener("change", onSystemChange);
  return () => {
    media.removeEventListener("change", onSystemChange);
    unsubscribe();
  };
};

export const setThemePreferenceAtom = atom(
  null,
  (
    get,
    set,
    update: ThemePreference | ((previous: ThemePreference) => ThemePreference),
  ) =>
    set(themeStateAtom, {
      type: "preference",
      preference:
        typeof update === "function"
          ? update(get(desiredTheme).preference)
          : update,
      persist: true,
    }),
);
