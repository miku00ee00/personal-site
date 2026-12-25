"use client";

import { useSyncExternalStore } from "react";

import { createThemeScript } from "#site/design/theme/theme-script.helper";

const source = createThemeScript();
const subscribe = () => () => {};

export default function ThemeScript() {
  // Only the initial HTML can run this script. Client-rendered errors use ThemeSync.
  const script = useSyncExternalStore(
    subscribe,
    () => null,
    () => source,
  );
  if (script === null) return null;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
