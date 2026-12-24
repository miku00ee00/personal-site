import { ROUTES } from "#lib/shared/routes/routes.const";
import {
  parseTerminalHash,
  pathHash,
  terminalPath,
  terminalHash,
  type TerminalLocation,
} from "#lib/shared/terminal/location.helper";

const changed = "terminal-location";

export const subscribeToTerminalLocation = (update: () => void) => {
  window.addEventListener("popstate", update);
  window.addEventListener("hashchange", update);
  window.addEventListener(changed, update);
  return () => {
    window.removeEventListener("popstate", update);
    window.removeEventListener("hashchange", update);
    window.removeEventListener(changed, update);
  };
};

const standalone = () =>
  location.pathname === ROUTES.TERMINAL ||
  location.pathname.startsWith(`${ROUTES.TERMINAL}/`);

export const readTerminalHash = () => {
  if (!standalone() || location.hash.startsWith("#/")) return location.hash;
  return pathHash(
    location.pathname.slice(ROUTES.TERMINAL.length + 1),
    new URLSearchParams(location.search),
  );
};

export const navigateTerminal = (
  changes: Partial<TerminalLocation>,
  replace = false,
) => {
  const next = { ...parseTerminalHash(readTerminalHash()), ...changes };
  const url = standalone()
    ? terminalPath(next)
    : location.pathname + location.search + terminalHash(next);
  if (url === location.pathname + location.search + location.hash) return;
  if (replace) history.replaceState(null, "", url);
  else history.pushState(null, "", url);
  // Native history writes don't dispatch hashchange.
  window.dispatchEvent(new Event(changed));
};
