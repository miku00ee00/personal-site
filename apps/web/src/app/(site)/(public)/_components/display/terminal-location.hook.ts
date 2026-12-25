import { useEffect, useSyncExternalStore } from "react";

import { parseTerminalHash } from "#lib/shared/terminal/location.helper";

import {
  navigateTerminal,
  subscribeToTerminalLocation,
} from "./terminal-location.browser";

export const useTerminalLocation = () => {
  const hash = useSyncExternalStore(
    subscribeToTerminalLocation,
    () => location.hash,
    () => "",
  );
  const current = parseTerminalHash(hash);
  useEffect(() => {
    if (current.program) navigateTerminal({}, true);
  }, [current.program, hash]);
  return current;
};
