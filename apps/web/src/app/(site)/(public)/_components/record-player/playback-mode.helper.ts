import type { PlaybackMode } from "#lib/shared/audio/playback.schema";

export const playbackModeLabels: Readonly<Record<PlaybackMode, string>> = {
  "repeat-all": "Repeat all",
  "repeat-one": "Repeat one",
  shuffle: "Shuffle",
};
export function cyclePlaybackMode(mode: PlaybackMode): PlaybackMode {
  if (mode === "repeat-all") return "repeat-one";
  return mode === "repeat-one" ? "shuffle" : "repeat-all";
}
