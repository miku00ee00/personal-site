import { useSyncExternalStore } from "react";

import { parseTerminalHash } from "#modules/routes/terminal/location.helper";

import { subscribeToTerminalLocation } from "./terminal-location.browser";

export const useTerminalLocation = () => {
  const hash = useSyncExternalStore(
    subscribeToTerminalLocation,
    () => location.hash,
    () => "",
  );
  return parseTerminalHash(hash);
};
