import { useStore } from "jotai";
import { useCallback, useSyncExternalStore } from "react";

import { playbackAtom } from "#atoms/audio/playback.atom";

// Each streamed control hydrates with the same pending state it rendered on the server.
const serverPlayback = () => undefined;
export function usePlayback() {
  const store = useStore();
  const subscribe = useCallback(
    (notify: () => void) => store.sub(playbackAtom, notify),
    [store],
  );
  return useSyncExternalStore(
    subscribe,
    () => store.get(playbackAtom),
    serverPlayback,
  );
}
