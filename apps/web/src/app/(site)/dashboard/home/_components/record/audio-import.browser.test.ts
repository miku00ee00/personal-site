import { afterEach, expect, test, vi } from "vitest";

import { uploadObject } from "#dashboard/browser/file-transfer.browser";
import { MAX_AUDIO_BYTES } from "#modules/audio/audio.schema";

import {
  audioExtension,
  importRecording,
  riffText,
} from "./audio-import.browser";

vi.mock("#dashboard/browser/file-transfer.browser", () => ({
  uploadObject: vi.fn(),
  UploadError: class extends Error {},
}));
vi.mock("music-metadata", () => ({
  parseBlob: async () => ({
    format: { container: "FLAC", codec: "FLAC", duration: 1 },
    common: { title: "Test" },
    native: {},
  }),
}));
afterEach(() => vi.unstubAllGlobals());

test("accepts only supported audio codecs", () => {
  expect(audioExtension({ container: "MPEG", codec: "MPEG 1 Layer 3" })).toBe(
    "mp3",
  );
  expect(audioExtension({ container: "M4A/isom", codec: "MPEG-4/AAC" })).toBe(
    "m4a",
  );
  expect(audioExtension({ container: "FLAC", codec: "FLAC" })).toBe("flac");
  expect(audioExtension({ container: "WAVE", codec: "PCM" })).toBe("wav");
  for (const format of [
    { container: "WAVE", codec: "ADPCM" },
    { codec: "ALAC" },
    { codec: "MPEG-4/AAC", hasVideo: true },
  ])
    expect(() => audioExtension(format)).toThrow("Choose an MP3");
});

test("recovers UTF-8 WAV tags and preserves Latin-1", () => {
  expect(riffText(Buffer.from("导入检查").toString("latin1"))).toBe("导入检查");
  expect(riffText("Café")).toBe("Café");
});

test("rejects invalid URLs, empty files and oversized downloads before reading metadata", async () => {
  const request = vi.fn().mockResolvedValueOnce(
    new Response("x", {
      headers: { "Content-Length": String(MAX_AUDIO_BYTES + 1) },
    }),
  );
  vi.stubGlobal("fetch", request);
  await expect(importRecording("file:///a")).rejects.toThrow("HTTP");
  await expect(importRecording(new File([], "empty.wav"))).rejects.toThrow(
    "empty",
  );
  expect(request).not.toHaveBeenCalled();
  await expect(importRecording("https://example.com/audio")).rejects.toThrow(
    "50 MiB",
  );
  expect(request).toHaveBeenCalledWith(
    expect.any(URL),
    expect.objectContaining({
      credentials: "omit",
      referrerPolicy: "no-referrer",
    }),
  );
});

test("uploads the original with a unique path and only public tags", async () => {
  const original = new File(["bytes"], "private-name.flac");
  const recording = { title: "Test", artist: "", duration: 1 };
  const encoded = Buffer.from(JSON.stringify(recording)).toString("base64url");
  const upload = vi.mocked(uploadObject);
  upload.mockResolvedValue("public");
  vi.stubGlobal(
    "Audio",
    class {
      canPlayType() {
        return "probably";
      }
    },
  );
  await importRecording(original);
  await importRecording(original);
  expect(upload).toHaveBeenCalledTimes(2);
  const { path } = upload.mock.calls[1][1];
  expect(path).toMatch(/^audio\/[0-9a-f-]{36}\.flac$/);
  expect(upload.mock.calls[0][1].path).not.toBe(path);
  expect(upload.mock.calls[1][0]).toBe(original);
  expect(upload).toHaveBeenLastCalledWith(original, {
    path,
    type: "audio/flac",
    metadata: { recording: encoded },
  });
});
