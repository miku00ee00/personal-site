import { expect, mock, test, vi } from "bun:test";
import { rejects } from "node:assert/strict";

test.each([undefined, "https://worktree.s3.localhost:8443"])(
  "downloads only trusted bucket URLs with presign endpoint %s",
  async (presignEndpoint) => {
    const requests: string[] = [];
    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch: (request) => {
        const { pathname } = new URL(request.url);
        requests.push(pathname);
        if (pathname === "/bucket/redirect")
          return new Response(null, {
            status: 302,
            headers: { Location: "/bucket/other" },
          });
        if (pathname === "/bucket/empty") return new Response("");
        return new Response("sample");
      },
    });
    try {
      const origin = server.url.origin;
      const bucket = `${presignEndpoint ?? origin}/bucket`;
      await mock.module("server-only", () => ({}));
      await mock.module("#env/env.service", () => ({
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
      await server.stop(true);
    }
  },
);
