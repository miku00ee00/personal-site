import * as z from "zod";

export const MAX_AUDIO_SECONDS = 15 * 60;
export const audioIdSchema = z
  .string()
  .max(100)
  .regex(/^[A-Za-z0-9_-]+$/);
export const manifestSchema = z.strictObject({
  title: z.string().min(1).max(200),
  artist: z.string().max(200),
  duration: z.number().positive().max(MAX_AUDIO_SECONDS),
  file: z.enum(["track.mp3", "track.wav"]),
});
export type AudioTrack = Readonly<{
  id: string;
  title: string;
  artist: string;
  src: string;
  duration: number;
  descriptionSrc: string | null;
  spectrumSrc: string | null;
}>;

export const sourceContentType = (name: string) => {
  switch (name.split(".").at(-1)?.toLowerCase() ?? "") {
    case "wav":
      return "audio/wav";
    case "mp3":
      return "audio/mpeg";
    case "flac":
      return "audio/flac";
    case "m4a":
      return "audio/mp4";
    default:
      throw new Error("Invalid audio extension.");
  }
};
