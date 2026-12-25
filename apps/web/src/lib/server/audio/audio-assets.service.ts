import "server-only";
import { cacheTag } from "next/cache";

import { audioIdSchema, type AudioTrack } from "#lib/shared/audio/audio.schema";

import { requireAdmin } from "../auth/session.service";
import { CACHE_TAGS } from "../cache/cache-tags.const";
import { listObjects } from "../s3/s3.service";
import { readAsset } from "./manifest.service";

const readAssets = async (ids: readonly string[]) => {
  const assets: AudioTrack[] = [];
  for (let i = 0; i < ids.length; i += 6) {
    const batch = await Promise.all(ids.slice(i, i + 6).map(readAsset));
    for (const asset of batch) if (asset) assets.push(asset);
  }
  return assets;
};
const readLibrary = async () => {
  const ids = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await listObjects("audio/", cursor);
    for (const { Prefix } of page.CommonPrefixes ?? []) {
      const id = Prefix?.match(/^audio\/([^/]+)\/$/)?.[1];
      if (id && audioIdSchema.safeParse(id).success) ids.add(id);
    }
    cursor = page.NextContinuationToken;
  } while (cursor);
  return readAssets([...ids].sort());
};
export const listAudioAssets = async () => {
  await requireAdmin();
  return readLibrary();
};
export const queryPlaylist = async (): Promise<readonly AudioTrack[]> => {
  "use cache";
  cacheTag(CACHE_TAGS.audio);
  return readLibrary();
};
