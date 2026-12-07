import { expect, mock, test } from "bun:test";

import { imageCompression } from "../images/image-compression.extension";
import { fileValidation } from "./extensions/file-validation.extension";
import { createUploadTask } from "./upload-task.service";
import type { UploadTarget } from "./upload.type";

const file = new File(["original"], "file.bin");
const target: UploadTarget = {
  url: "url",
  endpoint: "endpoint",
  chunkSize: 6 * 1024 * 1024,
  headers: {},
  metadata: {},
  exists: async () => false,
};
const transfer = () => ({
  start: async () => {},
  cancel: () => {},
  expired: () => false,
});

test("passes the original file through when no extension is configured", async () => {
  const prepare = mock(async (_file: File) => target);
  const send = mock((_file: File) => transfer());
  const result = await createUploadTask(file, { prepare }, send).start();
  expect(prepare.mock.calls[0][0]).toBe(file);
  expect(send.mock.calls[0][0]).toBe(file);
  expect(result).toBe(target.url);
});

test("runs extensions in order before signing, and retries without processing or signing again", async () => {
  const transformed = new File(["new"], "new.bin");
  const process = mock(() => transformed);
  const prepare = mock(async (input: File) => {
    expect(input).toBe(transformed);
    return target;
  });
  const start = mock(async () => {}).mockRejectedValueOnce(
    new Error("interrupted"),
  );
  const task = createUploadTask(
    file,
    {
      prepare,
      extensions: [
        fileValidation,
        { label: "Transform", process },
        imageCompression,
      ],
    },
    (input) => {
      expect(input).toBe(transformed);
      return { ...transfer(), start };
    },
  );
  expect(await task.start().catch(String)).toContain("interrupted");
  expect(await task.start()).toBe(target.url);
  expect(start).toHaveBeenCalledTimes(2);
  expect(process).toHaveBeenCalledTimes(1);
  expect(prepare).toHaveBeenCalledTimes(1);
});

test("invalid files never reach signing", async () => {
  const prepare = mock(async () => target);
  const task = createUploadTask(
    new File([], "empty"),
    { prepare, extensions: [fileValidation] },
    transfer,
  );
  expect(await task.start().catch(String)).toContain("non-empty");
  expect(prepare).not.toHaveBeenCalled();
});

test("cancellation during signing prevents a late upload", async () => {
  const signing = Promise.withResolvers<UploadTarget>();
  const send = mock(transfer);
  const task = createUploadTask(file, { prepare: () => signing.promise }, send);
  const pending = task.start();
  task.cancel();
  signing.resolve(target);
  expect(await pending.catch(String)).toContain("AbortError");
  expect(send).not.toHaveBeenCalled();
});
