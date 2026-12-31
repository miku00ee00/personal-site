import { readFile } from "node:fs/promises";
import { env } from "node:process";
import { isDeepStrictEqual } from "node:util";

import * as Effect from "effect/Effect";

import {
  readManifest,
  putManifest,
  readAsset,
} from "#/services/audio/manifest.service";
import { Env, S3 } from "#modules/app.layer";

export const uploadMissing = Effect.fn(function* (
  key: string,
  contentType: string,
  load: Effect.Effect<Uint8Array, Error>,
) {
  const s3 = yield* S3;
  const existing = yield* s3.headObject(key);
  if (existing) {
    if (!existing.ContentLength)
      return yield* Effect.fail(new Error(`Empty object: ${key}`));
    return;
  }
  yield* s3.putObject(key, yield* load, {
    contentType,
    createOnly: true,
  });
  console.log(`Uploaded ${key}`);
});

const builtIn = (key: string, contentType: string) =>
  uploadMissing(
    key,
    contentType,
    Effect.tryPromise(() =>
      readFile(new URL(`../apps/web/storage/${key}`, import.meta.url)),
    ),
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

export const syncAudio = Effect.gen(function* () {
  for (const { id, file, ...info } of builtInTracks) {
    const manifest = { file, ...info };
    const existing = yield* readManifest(id);
    if (existing !== null && !isDeepStrictEqual(existing, manifest))
      return yield* Effect.fail(new Error(`Conflicting manifest: ${id}`));
    yield* builtIn(
      `audio/${id}/${file}`,
      file === "track.wav" ? "audio/wav" : "audio/mpeg",
    );
    yield* builtIn(`audio/${id}/spectrum.bin`, "application/octet-stream");
    yield* builtIn(`audio/${id}/description.vtt`, "text/vtt");
    if (!existing) yield* putManifest(id, manifest);
    if (!(yield* readAsset(id)))
      return yield* Effect.fail(new Error(`Incomplete recording: ${id}`));
  }
});

if (import.meta.main)
  await syncAudio.pipe(
    Effect.provide(S3.layer),
    Effect.provide(Env.layer(env)),
    Effect.runPromise,
  );
