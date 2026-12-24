import { z } from "zod";

import { MAX_AUDIO_SECONDS } from "#lib/shared/audio/audio.schema";

export const audioRecordSchema = z.object({
  title: z.string(),
  artist: z.string(),
  source_url: z.string().nullish(),
  playback_path: z.string().min(1),
  spectrum_path: z.string().optional(),
  description_path: z.string().optional(),
  duration: z.number().positive().max(MAX_AUDIO_SECONDS),
  status: z.literal("ready"),
  created_at: z.iso.datetime({ offset: true }),
});

export type AudioRecord = z.infer<typeof audioRecordSchema>;
export const audioAssetKey = (id: string) => `audio.asset.${id}`;
export const parseAudioRecord = (row: { key: string; value: unknown }) => ({
  ...audioRecordSchema.parse(row.value),
  id: row.key.slice("audio.asset.".length),
});
