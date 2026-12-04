import { useSyncExternalStore } from "react";

import { media } from "#design/tokens.stylex";

const wideQuery = media.deskWide.replace("@media ", "");
function subscribeWidth(update: () => void) {
  const query = matchMedia(wideQuery);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}
const readWidth = () => matchMedia(wideQuery).matches;
const serverWidth = () => null;

export function useWideDesk() {
  return useSyncExternalStore(subscribeWidth, readWidth, serverWidth);
}
