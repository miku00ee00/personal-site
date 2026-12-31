import { afterEach, expect, test, vi } from "vitest";

import type { signObjectUpload } from "#dashboard/actions/s3.actions";

import { uploadObject } from "./file-transfer.browser";

const sign = vi.hoisted(() => vi.fn<typeof signObjectUpload>());
vi.mock("#dashboard/actions/s3.actions", () => ({ signObjectUpload: sign }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const original = new Blob(["bytes"]);
const signed = {
  signedUrl: "signed",
  url: "public",
  headers: { "x-test": "from-signer" },
};
const options = {
  path: "audio/id.wav",
  type: "audio/wav",
  metadata: { recording: "e30" },
};

test("forwards the signed headers and original bytes in one PUT", async () => {
  sign.mockResolvedValue(signed);
  const put = vi.fn<typeof fetch>().mockResolvedValue(new Response(null));
  vi.stubGlobal("fetch", put);
  await expect(uploadObject(original, options)).resolves.toBe("public");
  expect(sign).toHaveBeenCalledExactlyOnceWith({
    ...options,
    size: original.size,
  });
  expect(put).toHaveBeenCalledExactlyOnceWith("signed", {
    method: "PUT",
    body: original,
    credentials: "omit",
    headers: signed.headers,
  });
  expect(put.mock.calls[0][1]?.body).toBe(original);
});

test("reports a failed PUT", async () => {
  sign.mockResolvedValue(signed);
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(null, { status: 412 })),
  );
  await expect(uploadObject(original, options)).rejects.toThrow(
    "Upload failed",
  );
});
