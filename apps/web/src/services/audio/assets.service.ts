import "server-only";
import * as Effect from "effect/Effect";

import { S3 } from "#modules/app.layer";
import { audioIdSchema } from "#modules/audio/audio.schema";

import { readAsset } from "./manifest.service";

export const queryPlaylist = Effect.gen(function* () {
  const s3 = yield* S3;
  const ids = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = yield* s3.listObjects("audio/", cursor);
    for (const { Prefix } of page.CommonPrefixes ?? []) {
      const id = Prefix?.match(/^audio\/([^/]+)\/$/)?.[1];
      if (id && audioIdSchema.safeParse(id).success) ids.add(id);
    }
    cursor = page.NextContinuationToken;
  } while (cursor);
  const tracks = yield* Effect.forEach([...ids].sort(), readAsset, {
    concurrency: 6,
  });
  return tracks.filter((track) => track !== null);
});
