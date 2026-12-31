import * as Effect from "effect/Effect";
import { expect, test, vi } from "vitest";

import { MAX_AUDIO_BYTES } from "#modules/audio/audio.schema";
import { encode } from "#modules/base64-json.schema";
import { S3 } from "#s3/s3.service";

import { queryPlaylist } from "./audio.service";

vi.mock("server-only", () => ({}));

const recording = { title: "星空 / 🎵", artist: "テスト", duration: 3.125 };

const keys = (...paths: string[]) =>
  paths.map((path) => ({ Key: `audio/${path}`, Size: 100 }));
const head = {
  $metadata: {},
  ContentLength: 100,
  Metadata: { recording: encode(recording) },
};
const playlist = (
  listObjects: S3["Service"]["listObjects"],
  headObject: S3["Service"]["headObject"],
) =>
  queryPlaylist.pipe(
    Effect.provideService(S3, {
      signUpload: vi.fn(),
      putObject: vi.fn(),
      deleteObject: vi.fn(),
      listObjects,
      headObject,
      getPublicUrl: (key) => key,
    }),
    Effect.runPromise,
  );

test("publishes Unicode tags from ASCII metadata", async () => {
  const tracks = [
    recording,
    { ...recording, artist: "" },
    { title: "雨".repeat(200), artist: "雪".repeat(200), duration: 900 },
  ];
  const metadata = tracks.map((track) => encode(track));
  for (const [i, tags] of metadata.entries()) {
    expect(tags).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(JSON.parse(Buffer.from(tags, "base64url").toString())).toEqual(
      tracks[i],
    );
  }
  const files = new Map<string, Record<string, string>>([
    ...metadata.map(
      (tags, i) => [`audio/${i}.mp3`, { recording: tags }] as const,
    ),
    ["audio/bad.mp3", { recording: `${metadata[0]}!` }],
    [
      "audio/invalid.mp3",
      { recording: Buffer.from("bad json").toString("base64url") },
    ],
    ["audio/long.mp3", { recording: encode({ ...recording, duration: 901 }) }],
  ]);
  const result = await playlist(
    () =>
      Effect.succeed({
        $metadata: {},
        Contents: Array.from(files.keys(), (Key) => ({ Key, Size: 100 })),
      }),
    (key) => Effect.succeed({ ...head, Metadata: files.get(key) }),
  );
  expect(result).toMatchObject(tracks);
});

test("lists all pages and skips empty, conflicting and malformed tracks", async () => {
  const listObjects = vi
    .fn()
    .mockReturnValueOnce(
      Effect.succeed({
        Contents: keys(
          "a.m4a",
          "d.wav",
          "e.mp3",
          "nested/file.mp3",
          "notes.txt",
        ),
        NextContinuationToken: "page2",
      }),
    )
    .mockReturnValueOnce(
      Effect.succeed({
        Contents: [
          ...keys("e.flac", "f.flac"),
          { Key: "audio/b.mp3", Size: 0 },
          { Key: "audio/large.mp3", Size: MAX_AUDIO_BYTES + 1 },
        ],
      }),
    );
  const headObject = vi.fn((key: string) =>
    Effect.succeed(key === "audio/d.wav" ? { ...head, Metadata: {} } : head),
  );
  expect(await playlist(listObjects, headObject)).toEqual([
    {
      id: "a",
      ...recording,
      src: "audio/a.m4a",
    },
    { id: "f", ...recording, src: "audio/f.flac" },
  ]);
  expect(listObjects).toHaveBeenLastCalledWith("audio/", "page2", 1000);
  expect(headObject).toHaveBeenCalledTimes(3);
});

test("keeps six reads in flight and returns ready recordings in ID order", async () => {
  const second = Promise.withResolvers<void>();
  const others = Promise.withResolvers<void>();
  const headObject = vi.fn((key: string) =>
    Effect.promise(async () => {
      await (key === "audio/b.wav" ? second.promise : others.promise);
      return key === "audio/b.wav" ? null : head;
    }),
  );
  const tracks = playlist(
    () =>
      Effect.succeed({
        $metadata: {},
        Contents: keys(
          "g.wav",
          "b.wav",
          "f.wav",
          "a-z.wav",
          "d.wav",
          "a.wav",
          "e.wav",
        ),
      }),
    headObject,
  );
  await vi.waitFor(() => expect(headObject).toHaveBeenCalledTimes(6));
  second.resolve();
  await vi.waitFor(() => expect(headObject).toHaveBeenCalledTimes(7));
  others.resolve();
  expect((await tracks).map((track) => track.id)).toEqual([
    "a",
    "a-z",
    "d",
    "e",
    "f",
    "g",
  ]);
});

test("rejects the playlist with the original storage error", async () => {
  const failure = new Error("Storage unavailable");
  await expect(
    playlist(
      () => Effect.succeed({ $metadata: {}, Contents: keys("a.mp3") }),
      () => Effect.fail(failure),
    ),
  ).rejects.toBe(failure);
});
