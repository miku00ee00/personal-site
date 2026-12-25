"use server";
import { updateTag } from "next/cache";

import { importAudioFromUrl } from "../audio/audio-import.service";
import { withAuth } from "../auth/session.service";
import { CACHE_TAGS } from "../cache/cache-tags.const";

export const importAudio = withAuth(async (url: string) => {
  const error = await importAudioFromUrl(url);
  if (!error) updateTag(CACHE_TAGS.audio);
  return error;
});
