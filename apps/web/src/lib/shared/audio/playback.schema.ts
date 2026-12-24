import * as z from "zod";

import { playlist } from "./playlist.const";

export const playbackModeSchema = z.enum([
  "repeat-all",
  "repeat-one",
  "shuffle",
]);
export type PlaybackMode = z.infer<typeof playbackModeSchema>;

export const recordSessionSchema = z.object({
  version: z.literal(1),
  trackId: z.string().min(1),
  positions: z.record(z.string(), z.number().finite().nonnegative()),
});
export type RecordSession = Readonly<z.infer<typeof recordSessionSchema>>;
export const defaultRecordSession: RecordSession = {
  version: 1,
  trackId: playlist[0].id,
  positions: {},
};
