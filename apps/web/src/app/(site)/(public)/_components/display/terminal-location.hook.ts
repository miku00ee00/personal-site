import { useSyncExternalStore } from "react";

import { getWindow } from "#modules/browser";
import { parseTerminalHash } from "#modules/routes/terminal/location.helper";

import { subscribeToTerminalLocation } from "./terminal-location.browser";

export const useTerminalLocation = () => {
  const hash = useSyncExternalStore(
    subscribeToTerminalLocation,
    () => getWindow().location.hash,
    () => "",
  );
  return parseTerminalHash(hash);
};
