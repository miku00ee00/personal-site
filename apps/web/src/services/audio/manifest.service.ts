import "server-only";
import { NoSuchKey } from "@aws-sdk/client-s3";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";

import { S3 } from "#modules/app.layer";
import {
  audioIdSchema,
  manifestSchema,
  type AudioTrack,
} from "#modules/audio/audio.schema";

const manifestKey = (id: string) =>
  Effect.try(() => `audio/${audioIdSchema.parse(id)}/metadata.json`);

export const putManifest = Effect.fn(function* (id: string, value: unknown) {
  const s3 = yield* S3;
  const key = yield* manifestKey(id);
  const body = yield* Effect.try(() =>
    JSON.stringify(manifestSchema.parse(value)),
  );
  yield* s3.putObject(key, new TextEncoder().encode(body), {
    contentType: "application/json",
    createOnly: true,
  });
});

class InvalidManifest extends Data.TaggedError("InvalidManifest")<{
  readonly id: string;
}> {
  override get message() {
    return `Invalid manifest: ${this.id}`;
  }
}

export const readManifest = Effect.fn(function* (id: string) {
  const s3 = yield* S3;
  const key = yield* manifestKey(id);
  const object = yield* s3.getObject(key).pipe(
    Effect.catchIf(
      (error) => error instanceof NoSuchKey,
      () => Effect.succeed(null),
    ),
  );
  if (!object) return null;
  const { Body, ContentLength } = object;
  if (!Body || !ContentLength || ContentLength > 8192)
    return yield* new InvalidManifest({ id });
  const text = yield* Effect.tryPromise(() => Body.transformToString());
  return yield* Effect.try({
    try: () => manifestSchema.parse(JSON.parse(text)),
    catch: () => new InvalidManifest({ id }),
  });
}, Effect.scoped);

export const readAsset = Effect.fn(function* (id: string) {
  const manifest = yield* readManifest(id).pipe(
    Effect.catchIf(
      (error) => error instanceof InvalidManifest,
      () => Effect.succeed(null),
    ),
  );
  if (!manifest) return null;
  const s3 = yield* S3;
  const prefix = `audio/${id}/`;
  const track = prefix + manifest.file;
  const spectrum = `${prefix}spectrum.bin`;
  const description = `${prefix}description.vtt`;
  const [media, data, captions] = yield* Effect.all(
    [s3.headObject(track), s3.headObject(spectrum), s3.headObject(description)],
    { concurrency: 3 },
  );
  if (!media?.ContentLength || !data?.ContentLength) return null;
  const { title, artist, duration } = manifest;
  return {
    id,
    title,
    artist,
    duration,
    src: s3.getPublicUrl(track),
    spectrumSrc: s3.getPublicUrl(spectrum),
    descriptionSrc: captions?.ContentLength
      ? s3.getPublicUrl(description)
      : null,
  } satisfies AudioTrack;
});
