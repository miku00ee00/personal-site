import { expect, mock, test } from "bun:test";
import { rejects } from "node:assert/strict";

test("downloads from the configured bucket and checks every redirect", async () => {
  const requests: string[] = [];
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch: (request) => {
      const { pathname } = new URL(request.url);
      requests.push(pathname);
      if (pathname === "/bucket/redirect")
        return Response.redirect(new URL("/private", request.url));
      if (pathname === "/bucket/empty") return new Response("");
      return new Response("sample");
    },
  });
  try {
    const origin = server.url.origin;
    const bucket = `${origin}/bucket`;
    await mock.module("server-only", () => ({}));
    await mock.module("#env/env.service", () => ({
      ENV: { S3_PUBLIC_URL: bucket },
    }));
    const { downloadBytes, DownloadError } = await import("./download.service");
    expect(
      new TextDecoder().decode(await downloadBytes(`${bucket}/file`)),
    ).toBe("sample");
    for (const url of [
      `${bucket}/redirect`,
      `${bucket}/empty`,
      `${bucket}/../private`,
      `${bucket}-other/file`,
      `${bucket}/file?query=1`,
      "file:///local",
      "http://127.0.0.1/private",
    ]) {
      await rejects(() => downloadBytes(url), DownloadError);
    }
    expect(requests).toEqual([
      "/bucket/file",
      "/bucket/redirect",
      "/bucket/empty",
    ]);
  } finally {
    await server.stop(true);
  }
});
