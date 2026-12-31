import { readFile } from "node:fs/promises";
import { env } from "node:process";

import * as Effect from "effect/Effect";

import { Env, S3 } from "#modules/app.layer";
import { audioTypes, type Recording } from "#modules/audio/audio.schema";
import { encode } from "#modules/base64-json.schema";

export const uploadMissing = Effect.fn(function* (
  key: string,
  contentType: string,
  load: Effect.Effect<Uint8Array, Error>,
  recording?: Recording,
) {
  const s3 = yield* S3;
  if (yield* s3.headObject(key)) return;
  yield* s3.putObject(key, yield* load, {
    contentType,
    createOnly: true,
    metadata: recording && { recording: encode(recording) },
  });
  console.log(`Uploaded ${key}`);
});

const builtInTracks = [
  {
    id: "quiet-morning",
    extension: "wav",
    title: "A quiet morning",
    artist: "A little melody for this desk",
    duration: 16,
  },
  {
    id: "miku",
    extension: "mp3",
    title: "Miku feat. Hatsune Miku",
    artist: "Anamanaguchi",
    duration: 223.125,
  },
] as const;

export const syncAudio = Effect.gen(function* () {
  for (const { id, extension, ...info } of builtInTracks) {
    const key = `audio/${id}.${extension}`;
    yield* uploadMissing(
      key,
      audioTypes[extension],
      Effect.tryPromise(() =>
        readFile(new URL(`../apps/web/storage/${key}`, import.meta.url)),
      ),
      info,
    );
  }
});

if (import.meta.main)
  await syncAudio.pipe(
    Effect.provide(S3.layer),
    Effect.provide(Env.layer(env)),
    Effect.runPromise,
  );
