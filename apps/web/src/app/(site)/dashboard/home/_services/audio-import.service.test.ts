import * as Effect from "effect/Effect";
import { expect, test, vi } from "vitest";

import { S3 } from "#s3/s3.service";

import { publishRecording } from "./audio-import.service";

vi.mock("server-only", () => ({}));

const prepared = Effect.succeed({
  playback: Buffer.alloc(1),
  spectrum: new Uint8Array(1),
  manifest: { title: "Test", artist: "", duration: 1, file: "track.mp3" },
});

const storage = S3.of({
  headObject: () => Effect.succeed(null),
  putObject: vi.fn(),
  deleteCreatedObject: vi.fn(),
  getPublicUrl: vi.fn(),
  getSignedUploadUrl: vi.fn(),
  getObject: vi.fn(),
  listObjects: vi.fn(),
  deleteObject: vi.fn(),
});

test.each(["track.mp3", "spectrum.bin", "metadata.json", null])(
  "only cleans up owned uploads when publication fails at %s",
  async (failure) => {
    const conflict = new Error("Already exists");
    const deleted: string[] = [];
    const created: string[] = [];
    const bucket = S3.of({
      ...storage,
      putObject: (key, _body, options) => {
        expect(options.createOnly).toBe(true);
        if (failure && key.endsWith(failure)) return Effect.fail(conflict);
        created.push(key);
        return Effect.succeed({ ETag: `tag:${key}`, $metadata: {} });
      },
      deleteCreatedObject: (key, etag) => {
        expect(etag).toBe(`tag:${key}`);
        deleted.push(key);
        return Effect.succeed({ $metadata: {} });
      },
    });
    const result = publishRecording(prepared).pipe(
      Effect.provideService(S3, bucket),
      Effect.runPromise,
    );
    if (failure) {
      await expect(result).rejects.toBe(conflict);
      expect(deleted.sort()).toEqual(created.sort());
    } else {
      const id = await result;
      expect(created).toEqual(
        ["track.mp3", "spectrum.bin", "metadata.json"].map(
          (file) => `audio/${id}/${file}`,
        ),
      );
      expect(deleted).toEqual([]);
    }
  },
);

test("a stalled upload times out before commit and rolls back the owned file", async () => {
  const deleted = vi.fn(() => Effect.succeed({ $metadata: {} }));
  const writes: string[] = [];
  const bucket = S3.of({
    ...storage,
    putObject: (key) => {
      writes.push(key);
      return key.endsWith("spectrum.bin")
        ? Effect.never
        : Effect.succeed({ ETag: "owned", $metadata: {} });
    },
    deleteCreatedObject: deleted,
  });
  vi.useFakeTimers();
  try {
    const outcome = expect(
      publishRecording(prepared).pipe(
        Effect.provideService(S3, bucket),
        Effect.runPromise,
      ),
    ).rejects.toMatchObject({ _tag: "TimeoutError" });
    await vi.advanceTimersByTimeAsync(270_000);
    await outcome;
    expect(writes).toHaveLength(2);
    expect(deleted).toHaveBeenCalledExactlyOnceWith(writes[0], "owned");
  } finally {
    vi.useRealTimers();
  }
});

test("cancelling during the manifest write does not roll back a published recording", async () => {
  const committing = Promise.withResolvers<void>();
  const finish = Promise.withResolvers<void>();
  const deleted = vi.fn(() => Effect.succeed({ $metadata: {} }));
  const bucket = S3.of({
    ...storage,
    putObject: (key) =>
      Effect.promise(async () => {
        if (key.endsWith("metadata.json")) {
          committing.resolve();
          await finish.promise;
        }
        return { ETag: "owned", $metadata: {} };
      }),
    deleteCreatedObject: deleted,
  });
  const controller = new AbortController();
  const result = Effect.runPromiseExit(
    publishRecording(prepared).pipe(Effect.provideService(S3, bucket)),
    { signal: controller.signal },
  );
  await committing.promise;
  controller.abort();
  finish.resolve();
  await result;
  expect(deleted).not.toHaveBeenCalled();
});
