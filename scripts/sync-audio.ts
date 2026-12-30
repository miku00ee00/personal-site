import { readFile } from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";

import {
  readManifest,
  putManifest,
  readAsset,
} from "#/services/audio/manifest.service";
import { sourceContentType } from "#modules/audio/audio.schema";
import { headObject, putObject } from "#s3/s3.service";

export const uploadMissing = async (
  key: string,
  contentType: string,
  load: () => Promise<Uint8Array>,
) => {
  const existing = await headObject(key);
  if (existing) {
    if (!existing.ContentLength) throw new Error(`Empty object: ${key}`);
    return;
  }
  await putObject(key, await load(), {
    contentType,
    createOnly: true,
  });
  console.log(`Uploaded ${key}`);
};

const builtIn = (key: string, contentType: string) =>
  uploadMissing(key, contentType, () =>
    readFile(new URL(`../apps/web/storage/${key}`, import.meta.url)),
  );

const builtInTracks = [
  {
    id: "quiet-morning",
    file: "track.wav",
    title: "A quiet morning",
    artist: "A little melody for this desk",
    duration: 16,
  },
  {
    id: "miku",
    file: "track.mp3",
    title: "Miku feat. Hatsune Miku",
    artist: "Anamanaguchi",
    duration: 223.125,
  },
] as const;

export const syncAudio = async () => {
  for (const { id, file, ...info } of builtInTracks) {
    const manifest = { file, ...info };
    const existing = await readManifest(id);
    if (existing !== null && !isDeepStrictEqual(existing, manifest))
      throw new Error(`Conflicting manifest: ${id}`);
    await builtIn(`audio/${id}/${file}`, sourceContentType(file));
    await builtIn(`audio/${id}/spectrum.bin`, "application/octet-stream");
    await builtIn(`audio/${id}/description.vtt`, "text/vtt");
    if (!existing) await putManifest(id, manifest);
    if (!(await readAsset(id))) throw new Error(`Incomplete recording: ${id}`);
  }
};

if (import.meta.main) await syncAudio();
