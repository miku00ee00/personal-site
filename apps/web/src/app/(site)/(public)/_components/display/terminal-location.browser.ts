import { getWindow, onWindowEvent } from "#modules/browser";
import {
  parseTerminalHash,
  terminalHash,
  type TerminalLocation,
} from "#modules/routes/terminal/location.helper";

const changed = "terminal-location";
declare global {
  interface WindowEventMap {
    [changed]: Event;
  }
}

export const subscribeToTerminalLocation = (update: () => void) => {
  const controller = new AbortController();
  const { signal } = controller;
  onWindowEvent("popstate", update, { signal });
  onWindowEvent("hashchange", update, { signal });
  onWindowEvent(changed, update, { signal });
  return () => controller.abort();
};

export const navigateTerminal = (
  changes: Partial<TerminalLocation>,
  replace = false,
) => {
  const { location, history } = getWindow();
  const next = { ...parseTerminalHash(location.hash), ...changes };
  const url = location.pathname + location.search + terminalHash(next);
  if (url === location.pathname + location.search + location.hash) return;
  if (replace) history.replaceState(null, "", url);
  else history.pushState(null, "", url);
  // Native history writes don't dispatch hashchange.
  getWindow().dispatchEvent(new Event(changed));
};
