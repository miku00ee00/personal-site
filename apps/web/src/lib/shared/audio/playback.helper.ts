import { clamp, isEqual } from "es-toolkit";

import type { AudioTrack } from "./audio.schema";
import type { RecordSession, PlaybackMode } from "./playback.schema";

export const clampPosition = (value: number, duration: number): number =>
  Number.isFinite(value) ? clamp(value, 0, Math.max(0, duration - 0.05)) : 0;

export const normalizeRecordSession = (
  value: RecordSession,
  tracks: readonly AudioTrack[],
): RecordSession => {
  const trackId = tracks.some((track) => track.id === value.trackId)
    ? value.trackId
    : (tracks[0]?.id ?? value.trackId);
  const positions = Object.fromEntries(
    tracks.map((track) => [
      track.id,
      clampPosition(value.positions[track.id] ?? 0, track.duration),
    ]),
  );
  // Preserve identity for this tab's own writes; subscribers must not pause playback.
  if (trackId === value.trackId && isEqual(positions, value.positions))
    return value;
  return { ...value, trackId, positions };
};

const adjacentTrack = (
  playlist: readonly AudioTrack[],
  id: RecordSession["trackId"],
  direction: -1 | 1,
) => {
  const index = playlist.findIndex((track) => track.id === id);
  return (
    playlist[(index + direction + playlist.length) % playlist.length] ??
    playlist[0]
  );
};

export const formatPlaybackTime = (seconds: number): string => {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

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
