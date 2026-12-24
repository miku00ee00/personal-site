import { useSyncExternalStore } from "react";

import { deskWideQuery } from "../_design/layout.stylex";

function subscribeWidth(update: () => void) {
  const query = matchMedia(deskWideQuery);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}
const readWidth = () => matchMedia(deskWideQuery).matches;
const serverWidth = () => null;

export function useWideDesk() {
  return useSyncExternalStore(subscribeWidth, readWidth, serverWidth);
}
