import { createStoredPreferenceAtom } from "#atoms/storage/stored-preference.atom";
import {
  defaultRecordSession,
  playbackModeSchema,
  recordSessionSchema,
} from "#modules/audio/playback.schema";

export const recordSessionAtom = createStoredPreferenceAtom(
  "record",
  defaultRecordSession,
  recordSessionSchema,
);
export const playbackModeAtom = createStoredPreferenceAtom(
  "record-playback-mode",
  "repeat-all",
  playbackModeSchema,
);
