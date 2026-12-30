import "server-only";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

import ffmpeg from "ffmpeg-static";
import { parseFile } from "music-metadata";

import {
  ANALYSIS_SAMPLE_RATE,
  analyzeAudio,
} from "#/services/audio/audio-analysis.helper";
import { putManifest } from "#/services/audio/manifest.service";
import { downloadBytes, DownloadError } from "#/services/download.service";
import { displayFileName } from "#dashboard/helpers/file.helper";
import { ENV } from "#env/env.node";
import {
  type AudioTrack,
  MAX_AUDIO_SECONDS,
} from "#modules/audio/audio.schema";
import { deleteCreatedObject, putObject, headObject } from "#s3/s3.service";

const execute = promisify(execFile);

const titleFromUpload = (url: string) => {
  if (!url.startsWith(`${ENV.S3_PUBLIC_URL}/uploads/`)) return "";
  const filename = new URL(url).pathname.split("/").at(-1) ?? "";
  try {
    return displayFileName(decodeURIComponent(filename)).replace(
      /\.[^.]+$/,
      "",
    );
  } catch {
    return "";
  }
};

const transcode = async (directory: string, signal: AbortSignal) => {
  if (!ffmpeg) throw new Error("The audio decoder is not installed.");
  const playback = join(directory, "track.mp3");
  const pcm = join(directory, "analysis.pcm");
  const options = [
    "-v",
    "error",
    "-nostdin",
    "-protocol_whitelist",
    "file,pipe",
  ];
  await execute(
    ffmpeg,
    [
      ...options,
      "-i",
      join(directory, "source"),
      "-vn",
      "-map",
      "0:a:0",
      "-t",
      String(MAX_AUDIO_SECONDS),
      "-codec:a",
      "libmp3lame",
      "-b:a",
      "192k",
      playback,
    ],
    { signal },
  );
  await execute(
    ffmpeg,
    [
      ...options,
      "-i",
      playback,
      "-ac",
      "1",
      "-ar",
      String(ANALYSIS_SAMPLE_RATE),
      "-f",
      "s16le",
      pcm,
    ],
    { signal },
  );
  const { format } = await parseFile(playback, { duration: true });
  if (!format.duration)
    throw new Error("Cannot determine the recording duration.");
  const samples = await readFile(pcm);
  signal.throwIfAborted();
  return {
    duration: Math.min(format.duration, MAX_AUDIO_SECONDS),
    playback: await readFile(playback),
    spectrum: analyzeAudio(samples),
  };
};

export const publishRecording = async (
  playback: Uint8Array,
  spectrum: Uint8Array,
  signal: AbortSignal,
  details: Pick<AudioTrack, "title" | "artist" | "duration">,
) => {
  const id = randomUUID();
  const uploaded: { key: string; etag: string }[] = [];
  try {
    const playbackPath = `${id}/track.mp3`;
    const spectrumPath = `${id}/spectrum.bin`;
    const upload = async (
      path: string,
      bytes: Uint8Array,
      contentType: string,
    ) => {
      const key = `audio/${path}`;
      const { ETag } = await putObject(key, bytes, {
        contentType,
        signal,
        createOnly: true,
      });
      if (!ETag) throw new Error("Missing upload ETag.");
      uploaded.push({ key, etag: ETag });
    };

    // Conditional creation of the playback file claims this ID.
    if (await headObject(`audio/${id}/metadata.json`))
      throw new Error("Recording already exists.");
    await upload(playbackPath, playback, "audio/mpeg");
    await upload(spectrumPath, spectrum, "application/octet-stream");
    await putManifest(id, { ...details, file: "track.mp3" });
    return id;
  } catch (error) {
    await Promise.allSettled(
      uploaded.map(({ key, etag }) => deleteCreatedObject(key, etag)),
    );
    throw error;
  }
};
export const importAudioFromUrl = async (url: string) => {
  const signal = AbortSignal.timeout(270_000);
  const directory = await mkdtemp(join(tmpdir(), "desk-audio-"));
  try {
    const source = join(directory, "source");
    await writeFile(source, await downloadBytes(url), { signal });
    const { common, format } = await parseFile(source, { duration: true });
    if (!["MPEG", "MPEG-4", "WAVE", "FLAC"].includes(format.container ?? ""))
      return "Choose an MP3, M4A, WAV, or FLAC recording.";
    if (!format.duration || format.duration > MAX_AUDIO_SECONDS)
      return "Audio must be 15 minutes or shorter.";

    const { duration, playback, spectrum } = await transcode(directory, signal);
    await publishRecording(playback, spectrum, signal, {
      title: (
        common.title?.trim() ||
        titleFromUpload(url) ||
        "Untitled recording"
      ).slice(0, 200),
      artist: (common.artist ?? "").slice(0, 200),
      duration,
    });
  } catch (error) {
    if (error instanceof DownloadError) return error.message;
    if (
      signal.aborted ||
      (error instanceof Error && error.name === "TimeoutError")
    )
      return "Audio import timed out. Please try again.";
    console.error("Audio import failed.", error);
    return "Audio import failed. Check the file or URL and try again.";
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
};
