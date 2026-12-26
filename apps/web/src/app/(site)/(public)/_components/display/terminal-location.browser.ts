import {
  parseTerminalHash,
  terminalHash,
  type TerminalLocation,
} from "#modules/routes/terminal/location.helper";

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

export const navigateTerminal = (
  changes: Partial<TerminalLocation>,
  replace = false,
) => {
  const next = { ...parseTerminalHash(location.hash), ...changes };
  const url = location.pathname + location.search + terminalHash(next);
  if (url === location.pathname + location.search + location.hash) return;
  if (replace) history.replaceState(null, "", url);
  else history.pushState(null, "", url);
  // Native history writes don't dispatch hashchange.
  window.dispatchEvent(new Event(changed));
};
