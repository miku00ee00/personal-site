import "server-only";
import { lookup } from "node:dns/promises";
import { request as httpRequest, type IncomingMessage } from "node:http";
import { request as httpsRequest } from "node:https";

import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import ipaddr from "ipaddr.js";
import { z } from "zod";

import { Env } from "#modules/app.layer";
import { MAX_DOWNLOAD_BYTES } from "#modules/download";

export class DownloadError extends Data.TaggedError("DownloadError")<{
  readonly message: string;
  readonly cause?: unknown;
}> {}

const unavailable = (cause?: unknown) =>
  new DownloadError({ message: "Could not download the file.", cause });

const httpUrl = z.url({ protocol: /^https?$/ }).max(4096);
const isPublicAddress = (address: string) =>
  ipaddr.process(address).range() === "unicast";

const readBody = Effect.fn(function* (response: IncomingMessage) {
  if (Number(response.headers["content-length"]) > MAX_DOWNLOAD_BYTES)
    return yield* new DownloadError({ message: "File exceeds 50 MiB." });

  const chunks: Uint8Array[] = [];
  let size = 0;
  yield* Stream.fromAsyncIterable(response, unavailable).pipe(
    Stream.runForEach((chunk: unknown) => {
      if (!Buffer.isBuffer(chunk))
        return Effect.fail(new DownloadError({ message: "Invalid response." }));
      size += chunk.length;
      if (size > MAX_DOWNLOAD_BYTES)
        return Effect.fail(
          new DownloadError({ message: "File exceeds 50 MiB." }),
        );
      chunks.push(chunk);
      return Effect.void;
    }),
  );
  if (!size) return yield* new DownloadError({ message: "The file is empty." });
  return Buffer.concat(chunks, size);
});

const openResponse = Effect.fn(function* (url: URL, initial: boolean) {
  const env = yield* Env;
  const storage = new URL(`${env.S3_PUBLIC_URL}/`);
  const trusted =
    initial &&
    url.origin === storage.origin &&
    url.pathname.startsWith(storage.pathname) &&
    url.pathname !== storage.pathname &&
    !url.search &&
    !/%2f|%5c/i.test(url.pathname);
  if (url.username || url.password || (!trusted && url.port))
    return yield* new DownloadError({
      message: "Use a public HTTP or HTTPS URL on a standard port.",
    });

  // In Compose, only the browser can reach the public path-style bucket.
  const target =
    trusted &&
    env.S3_PRESIGN_ENDPOINT &&
    env.S3_PUBLIC_URL === `${env.S3_PRESIGN_ENDPOINT}/${env.S3_BUCKET}`
      ? new URL(`${env.S3_ENDPOINT}${url.pathname}`)
      : url;
  const hostname = target.hostname.replace(/^\[|\]$/g, "");
  const addresses = yield* Effect.tryPromise({
    try: () => lookup(hostname, { all: true }),
    catch: unavailable,
  });
  if (
    !addresses.length ||
    (!trusted && !addresses.every(({ address }) => isPublicAddress(address)))
  )
    return yield* new DownloadError({
      message: "Use a publicly accessible URL.",
    });

  // Pin the request to the address checked above, including after redirects.
  const address = addresses[0];
  const request = target.protocol === "https:" ? httpsRequest : httpRequest;
  const open = Effect.callback<IncomingMessage, DownloadError>(
    (resume, signal) => {
      const req = request(
        target,
        {
          signal,
          lookup: (_host, options, callback) => {
            if (options.all) callback(null, [address]);
            else callback(null, address.address, address.family);
          },
          headers: { "Accept-Encoding": "identity" },
        },
        (response) => resume(Effect.succeed(response)),
      );
      req.on("error", (cause) => resume(Effect.fail(unavailable(cause))));
      req.end();
    },
  );
  return yield* Effect.acquireRelease(
    open,
    (response) => Effect.sync(() => response.destroy()),
    { interruptible: true },
  );
});

const downloadOnce = Effect.fn(function* (input: string, initial: boolean) {
  const parsed = httpUrl.safeParse(input);
  if (!parsed.success)
    return yield* new DownloadError({
      message: "Use a valid HTTP or HTTPS URL.",
    });
  const url = new URL(parsed.data);
  const response = yield* openResponse(url, initial);
  if (
    [301, 302, 303, 307, 308].includes(response.statusCode ?? 0) &&
    response.headers.location
  ) {
    const next = URL.parse(response.headers.location, url);
    if (!next) return yield* unavailable();
    return next.href;
  }
  if (response.statusCode !== 200) return yield* unavailable();
  return yield* readBody(response);
}, Effect.scoped);

export const downloadBytes = Effect.fn(function* (url: string) {
  let target = url;
  for (let redirects = 0; redirects <= 3; redirects++) {
    const result = yield* downloadOnce(target, redirects === 0);
    if (typeof result !== "string") return result;
    target = result;
  }
  return yield* new DownloadError({ message: "Too many redirects." });
}, Effect.timeout("60 seconds"));
