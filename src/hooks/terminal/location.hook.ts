"use client";

import { useEffect, useSyncExternalStore } from "react";

import {
  navigateTerminal,
  readTerminalHash,
  subscribeToTerminalLocation,
} from "#lib/client/terminal/navigation.browser";
import { parseTerminalHash } from "#lib/shared/terminal/location.helper";

export const useTerminalLocation = (initialHash = "") => {
  // A legacy fragment is only visible in the browser. Wait for it before booting.
  const hash = useSyncExternalStore<string | null>(
    subscribeToTerminalLocation,
    readTerminalHash,
    () => initialHash || null,
  );
  const current = hash === null ? null : parseTerminalHash(hash);
  // Normalize legacy bookmarks without adding another Back step.
  useEffect(() => {
    if (current?.program) navigateTerminal({}, true);
  }, [current?.program, hash]);
  return current;
};
