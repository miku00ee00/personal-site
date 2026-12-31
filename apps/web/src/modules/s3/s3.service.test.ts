import {
  type HeadObjectCommand,
  type HeadObjectCommandOutput,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import * as Effect from "effect/Effect";
import { afterEach, expect, test, vi } from "vitest";

import { Env } from "#env/env.layer";
import { envSchema } from "#env/env.schema";

import { S3 } from "./s3.service";

vi.mock("server-only", () => ({}));

// Select the SDK's Promise overload for Vitest.
const clientPrototype: {
  send(command: HeadObjectCommand): Promise<HeadObjectCommandOutput>;
} = S3Client.prototype;

const settings = {
  DATABASE_URL: "postgresql://localhost/test",
  S3_ENDPOINT: "http://storage:8333",
  S3_PRESIGN_ENDPOINT: "https://worktree.s3.localhost",
  S3_BUCKET: "bucket",
  S3_REGION: "us-east-1",
  S3_FORCE_PATH_STYLE: "true",
  S3_ACCESS_KEY_ID: "test",
  S3_SECRET_ACCESS_KEY: "test",
  S3_PUBLIC_URL: "https://objects.s3.localhost/bucket",
  AUTH_TOKEN: "test",
  NEXT_PUBLIC_APP_TIMEZONE: "UTC",
};
const env = envSchema.parse(settings);

afterEach(() => {
  vi.restoreAllMocks();
});

test("signs for the browser while sending requests to the internal endpoint", async () => {
  const destroy = vi.spyOn(S3Client.prototype, "destroy");
  const send = vi
    .spyOn(clientPrototype, "send")
    .mockResolvedValue({ $metadata: {} });
  const program = Effect.gen(function* () {
    const s3 = yield* S3;
    const plain = yield* s3.signUpload("a file", 12, "text/plain");
    const url = new URL(plain.signedUrl);
    expect(plain.headers).toEqual({
      "content-type": "text/plain",
      "if-none-match": "*",
    });
    expect(url.origin).toBe(settings.S3_PRESIGN_ENDPOINT);
    expect(url.pathname).toBe("/bucket/a%20file");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("900");
    expect(url.searchParams.get("X-Amz-SignedHeaders")?.split(";")).toEqual(
      expect.arrayContaining(["host", "content-type", "if-none-match"]),
    );
    const upload = yield* s3.signUpload("audio/new.flac", 42, "audio/flac", {
      recording: "e30",
      label: "test",
    });
    const signed = new URL(upload.signedUrl);
    expect(upload.headers).toEqual({
      "content-type": "audio/flac",
      "if-none-match": "*",
      "x-amz-meta-recording": "e30",
      "x-amz-meta-label": "test",
    });
    expect(signed.searchParams.get("X-Amz-SignedHeaders")?.split(";")).toEqual(
      expect.arrayContaining([
        "content-length",
        ...Object.keys(upload.headers),
      ]),
    );
    for (const name of Object.keys(upload.headers))
      expect(signed.searchParams.has(name)).toBe(false);
    expect(s3.getPublicUrl("a/b #%.txt")).toBe(
      `${settings.S3_PUBLIC_URL}/a/b%20%23%25.txt`,
    );
    const head = s3.headObject("a file");
    expect(send).not.toHaveBeenCalled();
    yield* head;
    expect(destroy).not.toHaveBeenCalled();
  });
  await program.pipe(
    Effect.provide(S3.layer),
    Effect.provideService(Env, env),
    Effect.runPromise,
  );
  const client = send.mock.contexts[0];
  expect(client).toBeInstanceOf(S3Client);
  if (client instanceof S3Client)
    expect((await client.config.endpoint?.())?.hostname).toBe("storage");
  expect(destroy).toHaveBeenCalledTimes(2);
});

test("releases a shared client once and only treats a missing object as absent", async () => {
  const destroy = vi.spyOn(S3Client.prototype, "destroy");
  const unavailable = new Error("Unavailable");
  const send = vi
    .spyOn(clientPrototype, "send")
    .mockRejectedValueOnce(
      new S3ServiceException({
        name: "NotFound",
        $fault: "client",
        $metadata: { httpStatusCode: 404 },
      }),
    )
    .mockRejectedValueOnce(unavailable);
  const program = Effect.gen(function* () {
    const s3 = yield* S3;
    expect(yield* s3.headObject("missing")).toBeNull();
    return yield* s3.headObject("other");
  });
  await expect(
    program.pipe(
      Effect.provide(S3.layer),
      Effect.provideService(Env, { ...env, S3_PRESIGN_ENDPOINT: undefined }),
      Effect.runPromise,
    ),
  ).rejects.toBe(unavailable);
  expect(send).toHaveBeenCalledTimes(2);
  expect(destroy).toHaveBeenCalledTimes(1);
});

test("reports oversized metadata through the Effect error channel", async () => {
  const upload = Effect.gen(function* () {
    const s3 = yield* S3;
    yield* s3.signUpload("a", 1, "text/plain", {
      foo: "a".repeat(1024),
      bar: "b".repeat(1024),
    });
  });
  await expect(
    upload.pipe(
      Effect.flip,
      Effect.provide(S3.layer),
      Effect.provideService(Env, env),
      Effect.runPromise,
    ),
  ).resolves.toEqual(new Error("Object metadata exceeds 2 KiB."));
});
