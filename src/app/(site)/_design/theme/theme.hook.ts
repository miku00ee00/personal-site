"use client";
import { useAtomValue, useSetAtom } from "jotai";
import { useSyncExternalStore } from "react";

import { resolvedThemeAtom, themeAtom } from "./theme.atom";
import { Theme } from "./theme.const";
const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

/** Each hydration boundary starts with the server snapshot, even if the store is already mounted. */
const useHydrated = () =>
  useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);

export const useThemePreference = () => {
  const hydrated = useHydrated();
  const preference = useAtomValue(themeAtom);
  const setPreference = useSetAtom(themeAtom);
  return [hydrated ? preference : Theme.SYSTEM, setPreference] as const;
};
export const useResolvedTheme = () => {
  const hydrated = useHydrated();
  const theme = useAtomValue(resolvedThemeAtom);
  return hydrated ? theme : Theme.LIGHT;
};
