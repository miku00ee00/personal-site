import "server-only";
import { lookup } from "node:dns/promises";
import { request as httpRequest, type IncomingMessage } from "node:http";
import { request as httpsRequest } from "node:https";

import ipaddr from "ipaddr.js";
import { z } from "zod";

import { MAX_DOWNLOAD_BYTES } from "#dashboard/helpers/file.schema";
import { ENV } from "#env/env.service";

export class DownloadError extends Error {}

const httpUrl = z.url({ protocol: /^https?$/ }).max(4096);
const isPublicAddress = (address: string) =>
  ipaddr.process(address).range() === "unicast";

const requestBytes = async (
  url: URL,
  signal: AbortSignal,
  initial: boolean,
) => {
  const storage = new URL(`${ENV.S3_PUBLIC_URL}/`);
  const trusted =
    initial &&
    url.origin === storage.origin &&
    url.pathname.startsWith(storage.pathname) &&
    url.pathname !== storage.pathname &&
    !url.search &&
    !/%2f|%5c/i.test(url.pathname);
  if (url.username || url.password || (!trusted && url.port))
    throw new DownloadError(
      "Use a public HTTP or HTTPS URL on a standard port.",
    );

  // In Compose, only the browser can reach the public path-style bucket.
  const target =
    trusted &&
    ENV.S3_PRESIGN_ENDPOINT &&
    ENV.S3_PUBLIC_URL === `${ENV.S3_PRESIGN_ENDPOINT}/${ENV.S3_BUCKET}`
      ? new URL(`${ENV.S3_ENDPOINT}${url.pathname}`)
      : url;
  const hostname = target.hostname.replace(/^\[|\]$/g, "");
  const addresses = await lookup(hostname, { all: true });
  signal.throwIfAborted();
  if (
    !addresses.length ||
    (!trusted && !addresses.every(({ address }) => isPublicAddress(address)))
  )
    throw new DownloadError("Use a publicly accessible URL.");

  // Pin the request to the address checked above, including after redirects.
  const address = addresses[0];
  const request = target.protocol === "https:" ? httpsRequest : httpRequest;
  return new Promise<IncomingMessage>((resolve, reject) => {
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
      resolve,
    );
    req.on("error", reject);
    req.end();
  });
};

export const downloadBytes = async (url: string): Promise<Uint8Array> => {
  const signal = AbortSignal.timeout(60_000);
  let target = url;
  for (let redirects = 0; redirects <= 3; redirects++) {
    const parsed = httpUrl.safeParse(target);
    if (!parsed.success)
      throw new DownloadError("Use a valid HTTP or HTTPS URL.");
    const response = await requestBytes(
      new URL(parsed.data),
      signal,
      redirects === 0,
    );
    try {
      if (
        [301, 302, 303, 307, 308].includes(response.statusCode ?? 0) &&
        response.headers.location
      ) {
        target = new URL(response.headers.location, target).href;
        continue;
      }
      if (response.statusCode !== 200)
        throw new DownloadError("Could not download the file.");
      if (Number(response.headers["content-length"]) > MAX_DOWNLOAD_BYTES)
        throw new DownloadError("File exceeds 50 MiB.");
      let size = 0;
      const chunks: Uint8Array[] = [];
      for await (const chunk of response) {
        if (!Buffer.isBuffer(chunk))
          throw new DownloadError("Invalid response.");
        size += chunk.length;
        if (size > MAX_DOWNLOAD_BYTES)
          throw new DownloadError("File exceeds 50 MiB.");
        chunks.push(chunk);
      }
      if (!size) throw new DownloadError("The file is empty.");
      return Buffer.concat(chunks, size);
    } finally {
      response.destroy();
    }
  }
  throw new DownloadError("Too many redirects.");
};
