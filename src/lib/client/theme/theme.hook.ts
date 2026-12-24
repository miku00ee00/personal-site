"use client";
import { useAtomValue, useSetAtom } from "jotai";
import { useSyncExternalStore } from "react";

import { Theme } from "#lib/shared/theme/theme.const";

import { resolvedThemeAtom, themeAtom } from "./theme.atom";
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
