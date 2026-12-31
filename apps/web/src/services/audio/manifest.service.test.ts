import { NoSuchKey } from "@aws-sdk/client-s3";
import * as Effect from "effect/Effect";
import { expect, test, vi } from "vitest";

import { S3 } from "#s3/s3.service";

import { readAsset, readManifest } from "./manifest.service";

vi.mock("server-only", () => ({}));

const getObject = vi.fn();
const storage = S3.of({
  getObject,
  headObject: vi.fn(),
  getPublicUrl: vi.fn(),
  getSignedUploadUrl: vi.fn(),
  listObjects: vi.fn(),
  putObject: vi.fn(),
  deleteObject: vi.fn(),
  deleteCreatedObject: vi.fn(),
});
const read = readManifest("sample").pipe(Effect.provideService(S3, storage));
const play = readAsset("sample").pipe(Effect.provideService(S3, storage));

test("only a missing manifest is safe to create during sync", async () => {
  getObject.mockReturnValue(
    Effect.fail(new NoSuchKey({ message: "Missing", $metadata: {} })),
  );
  expect(await Effect.runPromise(read)).toBeNull();
  getObject.mockReturnValue(
    Effect.succeed({
      ContentLength: 2,
      Body: { transformToString: async () => "{}" },
    }),
  );
  await expect(Effect.runPromise(read)).rejects.toMatchObject({
    _tag: "InvalidManifest",
    id: "sample",
  });
  expect(await Effect.runPromise(play)).toBeNull();
});

test("the player propagates storage and body read failures", async () => {
  const offline = new Error("Offline");
  getObject.mockReturnValue(Effect.fail(offline));
  await expect(Effect.runPromise(play)).rejects.toBe(offline);
  getObject.mockReturnValue(
    Effect.succeed({
      ContentLength: 2,
      Body: {
        transformToString: async () => {
          throw offline;
        },
      },
    }),
  );
  await expect(Effect.runPromise(play)).rejects.toMatchObject({
    cause: offline,
  });
});
