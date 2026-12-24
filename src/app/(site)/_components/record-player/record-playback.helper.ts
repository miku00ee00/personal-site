import { clamp } from "es-toolkit";
import * as z from "zod";

import type { AudioTrack } from "#lib/shared/audio/audio.schema";
import {
  adjacentTrack,
  type RecordSession,
} from "#lib/shared/audio/record-session.helper";

export const playbackModeSchema = z.enum([
  "repeat-all",
  "repeat-one",
  "shuffle",
]);
export type PlaybackMode = z.infer<typeof playbackModeSchema>;
export const playbackModeLabels: Readonly<Record<PlaybackMode, string>> = {
  "repeat-all": "Repeat all",
  "repeat-one": "Repeat one",
  shuffle: "Shuffle",
};
export function cyclePlaybackMode(mode: PlaybackMode): PlaybackMode {
  if (mode === "repeat-all") return "repeat-one";
  return mode === "repeat-one" ? "shuffle" : "repeat-all";
}
export function nextRecordTrack(
  playlist: readonly AudioTrack[],
  id: RecordSession["trackId"],
  mode: PlaybackMode,
  direction: -1 | 1,
  random: number,
) {
  if (mode !== "shuffle") return adjacentTrack(playlist, id, direction);
  const candidates = playlist.filter((track) => track.id !== id);
  if (!candidates.length) return playlist[0];
  const index = clamp(
    Math.floor(random * candidates.length),
    0,
    candidates.length - 1,
  );
  return candidates[index];
}
