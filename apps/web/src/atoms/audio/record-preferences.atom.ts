import { createStoredPreferenceAtom } from "#atoms/storage/stored-preference.atom";
import {
  defaultRecordSession,
  recordSessionSchema,
  playbackModeSchema,
} from "#lib/shared/audio/playback.schema";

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
