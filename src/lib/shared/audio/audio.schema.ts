import * as z from "zod";

import { playlist } from "./playlist.const";

export const MAX_AUDIO_SECONDS = 15 * 60;

const trackEntrySchema = z.object({
  assetId: z.string().min(1).max(100),
  title: z.string().trim().min(1).max(200),
  artist: z.string().trim().max(200),
});
export const recordConfigSchema = z.object({
  tracks: z
    .array(trackEntrySchema)
    .max(100)
    .refine(
      (tracks) =>
        new Set(tracks.map((track) => track.assetId)).size === tracks.length,
      "Each recording can only appear once.",
    )
    .default(
      playlist.map((track) => ({
        assetId: track.id,
        title: track.title,
        artist: track.artist,
      })),
    ),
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

export type TrackEntry = z.infer<typeof trackEntrySchema>;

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
