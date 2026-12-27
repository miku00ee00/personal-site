import { ok, rejects } from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";

import { expect, test, vi } from "vitest";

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
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    ok(address && typeof address === "object");
    const origin = `http://127.0.0.1:${address.port}`;
    vi.resetModules();
    try {
      const bucket = `${presignEndpoint ?? origin}/bucket`;
      vi.doMock("server-only", () => ({}));
      vi.doMock("#env/env.service", () => ({
        ENV: {
          S3_PUBLIC_URL: bucket,
          S3_BUCKET: "bucket",
          S3_ENDPOINT: origin,
          S3_PRESIGN_ENDPOINT: presignEndpoint,
        },
      }));
      const { downloadBytes, DownloadError } =
        await import("./download.service");
      expect(
        new TextDecoder().decode(await downloadBytes(`${bucket}/a%20file`)),
      ).toBe("sample");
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
        await rejects(() => downloadBytes(url), DownloadError);
      }
      expect(requests).toEqual([
        "/bucket/a%20file",
        "/bucket/redirect",
        "/bucket/empty",
      ]);
    } finally {
      vi.doUnmock("#env/env.service");
      vi.doUnmock("server-only");
    }
  },
);
