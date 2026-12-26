import { expect, mock, test, vi } from "bun:test";

test("signs uploads for the browser while keeping server requests internal", async () => {
  const endpoint = "https://worktree.s3.localhost";
  await mock.module("server-only", () => ({}));
  await mock.module("#env/env.service", () => ({
    ENV: {
      S3_ENDPOINT: "http://storage:8333",
      S3_PRESIGN_ENDPOINT: endpoint,
      S3_BUCKET: "bucket",
      S3_REGION: "us-east-1",
      S3_FORCE_PATH_STYLE: true,
      S3_ACCESS_KEY_ID: "test",
      S3_SECRET_ACCESS_KEY: "test",
    },
  }));
  try {
    const { getSignedUploadUrl } = await import("./s3.service");
    const { s3 } = await import("./s3.instance");
    const url = new URL(await getSignedUploadUrl("a file", 12, "text/plain"));
    expect(url.origin).toBe(endpoint);
    expect(url.pathname).toBe("/bucket/a%20file");
    expect(url.searchParams.get("X-Amz-SignedHeaders")?.split(";")).toContain(
      "host",
    );
    expect((await s3.config.endpoint?.())?.hostname).toBe("storage");
  } finally {
    vi.doUnmock("#env/env.service");
    vi.doUnmock("server-only");
  }
});
