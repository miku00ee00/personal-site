"use client";

import { useSetAtom, useStore } from "jotai";
import { useCallback, useSyncExternalStore } from "react";

import {
  initialTheme,
  setThemePreferenceAtom,
  themeStateAtom,
} from "./theme.atom";
import { resolveTheme } from "./theme.helper";

// A streamed boundary can hydrate after another subscriber has restored the preference.
const useThemeSnapshot = () => {
  const store = useStore();
  const subscribe = useCallback(
    (notify: () => void) => store.sub(themeStateAtom, notify),
    [store],
  );
  return useSyncExternalStore(
    subscribe,
    () => store.get(themeStateAtom),
    () => initialTheme,
  );
};

export const useThemePreference = () => {
  const { preference } = useThemeSnapshot();
  const setPreference = useSetAtom(setThemePreferenceAtom);
  return [preference, setPreference] as const;
};

export const useResolvedTheme = () => {
  const { preference, systemDark } = useThemeSnapshot();
  return resolveTheme(preference, systemDark);
};
