"use client";

import { useResolvedTheme } from "#site/design/theme/theme.hook";

/** Keep theme changes in sync even when no theme control is visible. */
export default function ThemeSync() {
  useResolvedTheme();
  return null;
}
