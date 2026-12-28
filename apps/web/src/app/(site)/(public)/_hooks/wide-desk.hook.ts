import { useSyncExternalStore } from "react";

import { getWindow } from "#modules/browser";

import { deskWideQuery } from "../_design/layout.stylex";

function subscribeWidth(update: () => void) {
  const query = getWindow().matchMedia(deskWideQuery);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}
const readWidth = () => getWindow().matchMedia(deskWideQuery).matches;
const serverWidth = () => null;

export function useWideDesk() {
  return useSyncExternalStore(subscribeWidth, readWidth, serverWidth);
}
