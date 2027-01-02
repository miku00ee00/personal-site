import { useStore } from "jotai";
import { useSyncExternalStore } from "react";

import { playbackAtom } from "#atoms/audio/playback.atom";

// Each streamed control hydrates with the same pending state it rendered on the server.
const serverPlayback = () => undefined;
export function usePlayback() {
  const store = useStore();
  const subscribe = (notify: () => void) => store.sub(playbackAtom, notify);
  return useSyncExternalStore(
    subscribe,
    () => store.get(playbackAtom),
    serverPlayback,
  );
}
