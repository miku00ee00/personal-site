import { ok } from "node:assert/strict";
import { once } from "node:events";
import { createServer, IncomingMessage, type Server } from "node:http";

import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import { expect, test, vi } from "vitest";

import { Env } from "#env/env.layer";
import { MAX_DOWNLOAD_BYTES } from "#modules/download";

import { downloadBytes, DownloadError } from "./download.service";

vi.mock("server-only", () => ({}));

const listen = async (server: Server, presignEndpoint?: string) => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  ok(address && typeof address === "object");
  const origin = `http://127.0.0.1:${address.port}`;
  const bucket = `${presignEndpoint ?? origin}/bucket`;
  const env = Env.layer({
    DATABASE_URL: "postgresql://localhost/test",
    S3_PUBLIC_URL: bucket,
    S3_BUCKET: "bucket",
    S3_ENDPOINT: origin,
    S3_PRESIGN_ENDPOINT: presignEndpoint,
    S3_REGION: "us-east-1",
    S3_ACCESS_KEY_ID: "test",
    S3_SECRET_ACCESS_KEY: "test",
    S3_FORCE_PATH_STYLE: "true",
    AUTH_TOKEN: "test",
    NEXT_PUBLIC_APP_TIMEZONE: "UTC",
  });
  const download = (url: string) =>
    downloadBytes(url).pipe(Effect.provide(env), Effect.runPromise);
  return { bucket, download };
};

test.each([undefined, "https://worktree.s3.localhost:8443"])(
  "downloads only trusted bucket URLs with presign endpoint %s",
  async (presignEndpoint) => {
    const requests: string[] = [];
    await using server = createServer((request, response) => {
      const { pathname } = new URL(request.url ?? "/", "http://127.0.0.1");
      requests.push(pathname);
      if (pathname === "/bucket/redirect") {
        response.writeHead(302, { Location: "/bucket/other" });
      }
      response.end(pathname === "/bucket/empty" ? "" : "sample");
    });
    const { bucket, download } = await listen(server, presignEndpoint);
    expect(new TextDecoder().decode(await download(`${bucket}/a%20file`))).toBe(
      "sample",
    );
    for (const url of [
      `${bucket}/redirect`,
      `${bucket}/empty`,
      `${bucket}/../private`,
      `${bucket}-other/file`,
      `${bucket}/file%2fname`,
      `${bucket}/file%5Cname`,
      `${bucket.replace("://", "://user@")}/file`,
      `${bucket}/file?query=1`,
      "https://other.s3.localhost:8443/bucket/file",
      "file:///local",
      "http://127.0.0.1/private",
    ]) {
      await expect(download(url)).rejects.toBeInstanceOf(DownloadError);
    }
    expect(requests).toEqual([
      "/bucket/a%20file",
      "/bucket/redirect",
      "/bucket/empty",
    ]);
  },
);

test("rejects oversized downloads with or without a declared length", async () => {
  await using server = createServer((request, response) => {
    if (request.url === "/bucket/declared") {
      response.writeHead(200, { "Content-Length": MAX_DOWNLOAD_BYTES + 1 });
      response.flushHeaders();
      return;
    }
    const block = Buffer.alloc(1024 * 1024);
    for (let size = 0; size < MAX_DOWNLOAD_BYTES; size += block.length)
      response.write(block);
    response.end("!");
  });
  const { bucket, download } = await listen(server);
  for (const path of ["declared", "chunked"]) {
    await expect(download(`${bucket}/${path}`)).rejects.toMatchObject({
      _tag: "DownloadError",
      message: "File exceeds 50 MiB.",
    });
  }
});

test.each(["headers", "body"])(
  "cancels a stalled download waiting for %s",
  async (stage) => {
    const closed = vi.fn();
    await using server = createServer((_request, response) => {
      response.once("close", closed);
      if (stage === "body") response.write("partial");
    });
    const { bucket, download } = await listen(server);
    const started = once(server, "request");
    const read = vi.spyOn(IncomingMessage.prototype, Symbol.asyncIterator);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const outcome = expect(
        download(`${bucket}/stalled`),
      ).rejects.toBeInstanceOf(Cause.TimeoutError);
      await started;
      if (stage === "body")
        await vi.waitFor(() => expect(read).toHaveBeenCalled());
      await vi.advanceTimersByTimeAsync(60_000);
      await outcome;
    } finally {
      vi.useRealTimers();
      read.mockRestore();
    }
    await vi.waitFor(() => expect(closed).toHaveBeenCalledOnce());
  },
);
