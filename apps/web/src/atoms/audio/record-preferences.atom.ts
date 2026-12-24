import { createStoredPreferenceAtom } from "#atoms/storage/stored-preference.atom";
import {
  defaultRecordSession,
  recordSessionSchema,
  playbackModeSchema,
} from "#lib/shared/audio/playback.schema";

export const recordSessionAtom = createStoredPreferenceAtom(
  "redesign:record:v1",
  defaultRecordSession,
  recordSessionSchema,
);
export const playbackModeAtom = createStoredPreferenceAtom(
  "redesign:record-playback-mode:v1",
  "repeat-all",
  playbackModeSchema,
);
