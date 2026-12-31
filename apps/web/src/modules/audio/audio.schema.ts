import * as z from "zod";

export const MAX_AUDIO_SECONDS = 15 * 60;
export const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
const audioExtensionSchema = z.enum(["mp3", "wav", "m4a", "flac"]);
export const audioTypes: Record<
  z.infer<typeof audioExtensionSchema>,
  string
> = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  flac: "audio/flac",
};
export const audioKeySchema = z.templateLiteral([
  "audio/",
  z.string().regex(/^[A-Za-z0-9_-]{1,100}$/),
  ".",
  audioExtensionSchema,
]);
export type AudioKey = z.infer<typeof audioKeySchema>;
export const recordingSchema = z.strictObject({
  title: z.string().min(1).max(200),
  artist: z.string().max(200),
  duration: z.number().positive().max(MAX_AUDIO_SECONDS),
});
export type Recording = z.infer<typeof recordingSchema>;
export type AudioTrack = Readonly<Recording & { id: string; src: string }>;
