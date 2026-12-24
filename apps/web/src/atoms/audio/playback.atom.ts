import { atom } from "jotai";

import type { useRecordPlayer } from "#hooks/audio/record-player.hook";

// Undefined while streaming, null when the public playlist is empty.
export const playbackAtom = atom<
  ReturnType<typeof useRecordPlayer> | null | undefined
>(undefined);
