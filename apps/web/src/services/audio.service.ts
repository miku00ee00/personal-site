import "server-only";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";

import { S3 } from "#modules/app.layer";
import {
  MAX_AUDIO_BYTES,
  audioKeySchema,
  recordingSchema,
  type AudioKey,
  type AudioTrack,
} from "#modules/audio/audio.schema";
import { decode } from "#modules/base64-json.schema";

export const queryPlaylist = Effect.gen(function* () {
  const s3 = yield* S3;
  const files = new Map<string, AudioKey | null>();
  let cursor: string | undefined;
  do {
    const page = yield* s3.listObjects("audio/", cursor, 1000);
    for (const { Key, Size } of page.Contents ?? []) {
      const key = audioKeySchema.safeParse(Key).data;
      if (!key || !Size || Size > MAX_AUDIO_BYTES) continue;
      const id = key.slice("audio/".length, key.lastIndexOf("."));
      // Multiple extensions for the same ID make playback history ambiguous.
      files.set(id, files.has(id) ? null : key);
    }
    cursor = page.NextContinuationToken;
  } while (cursor);

  const tracks = yield* Effect.forEach(
    [...files.keys()].sort(),
    (id) =>
      Effect.gen(function* () {
        const key = files.get(id);
        if (!key) return null;
        const head = yield* s3.headObject(key);
        if (!head?.ContentLength) return null;
        const value = Option.getOrUndefined(decode(head.Metadata?.recording));
        const recording = recordingSchema.safeParse(value).data;
        if (!recording) return null;
        return {
          id,
          ...recording,
          src: s3.getPublicUrl(key),
        } satisfies AudioTrack;
      }),
    { concurrency: 6 },
  );
  return tracks.filter((track) => track !== null);
});
