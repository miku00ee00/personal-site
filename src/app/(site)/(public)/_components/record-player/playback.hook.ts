import { atom, useStore } from "jotai";
import { useCallback, useSyncExternalStore } from "react";

import type { useRecordPlayer } from "./use-record-player.hook";

export const playbackAtom = atom<
  ReturnType<typeof useRecordPlayer> | null | undefined
>(undefined);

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
