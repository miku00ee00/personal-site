"use client";
import { useAtomValue } from "jotai";

import { resolvedThemeAtom } from "#site/design/theme/theme.atom";

/** Keep theme changes in sync even when no theme control is visible. */
export default function ThemeSync() {
  useAtomValue(resolvedThemeAtom);
  return null;
}
