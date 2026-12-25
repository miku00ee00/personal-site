import * as z from "zod";

export const playbackModeSchema = z.enum([
  "repeat-all",
  "repeat-one",
  "shuffle",
]);
export type PlaybackMode = z.infer<typeof playbackModeSchema>;

export const recordSessionSchema = z.object({
  version: z.literal(1),
  // An empty ID resolves to the first available recording on initial playback.
  trackId: z.string(),
  positions: z.record(z.string(), z.number().finite().nonnegative()),
});
export type RecordSession = Readonly<z.infer<typeof recordSessionSchema>>;
export const defaultRecordSession: RecordSession = {
  version: 1,
  trackId: "",
  positions: {},
};
