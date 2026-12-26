"use server";
import { updateTag } from "next/cache";

import { withAuth } from "#/services/auth/session.service";
import { CACHE_TAGS } from "#modules/cache";

import { importAudioFromUrl } from "../_services/audio-import.service";

export const importAudio = withAuth(async (url: string) => {
  const error = await importAudioFromUrl(url);
  if (!error) updateTag(CACHE_TAGS.audio);
  return error;
});
