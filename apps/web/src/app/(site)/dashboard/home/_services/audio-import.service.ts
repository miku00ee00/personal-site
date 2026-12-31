import "server-only";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import ffmpeg from "ffmpeg-static";
import { parseFile } from "music-metadata";

import {
  ANALYSIS_SAMPLE_RATE,
  analyzeAudio,
} from "#/services/audio/audio-analysis.helper";
import { putManifest } from "#/services/audio/manifest.service";
import { downloadBytes } from "#/services/download.service";
import { displayFileName } from "#dashboard/helpers/file.helper";
import { S3 } from "#modules/app.layer";
import { MAX_AUDIO_SECONDS } from "#modules/audio/audio.schema";

const execute = promisify(execFile);

const titleFromUpload = (url: string, prefix: string) => {
  if (!url.startsWith(prefix)) return "";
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

const transcode = Effect.fn(function* (directory: string) {
  const decoder = ffmpeg;
  if (!decoder)
    return yield* Effect.fail(new Error("The audio decoder is not installed."));
  const playback = join(directory, "track.mp3");
  const pcm = join(directory, "analysis.pcm");
  const options = [
    "-v",
    "error",
    "-nostdin",
    "-protocol_whitelist",
    "file,pipe",
  ];
  const run = (args: string[]) =>
    Effect.tryPromise((signal) =>
      execute(decoder, [...options, ...args], { signal }),
    );
  yield* run([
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
  ]);
  yield* run([
    "-i",
    playback,
    "-ac",
    "1",
    "-ar",
    String(ANALYSIS_SAMPLE_RATE),
    "-f",
    "s16le",
    pcm,
  ]);
  const { format } = yield* Effect.tryPromise(() =>
    parseFile(playback, { duration: true }),
  );
  if (!format.duration)
    return yield* Effect.fail(
      new Error("Cannot determine the recording duration."),
    );
  const [samples, bytes] = yield* Effect.all(
    [
      Effect.tryPromise((signal) => readFile(pcm, { signal })),
      Effect.tryPromise((signal) => readFile(playback, { signal })),
    ],
    { concurrency: 2 },
  );
  return {
    duration: Math.min(format.duration, MAX_AUDIO_SECONDS),
    playback: bytes,
    spectrum: analyzeAudio(samples),
  };
});

export class InvalidAudio extends Data.TaggedError("InvalidAudio")<{
  readonly message: string;
}> {}

const prepareRecording = Effect.fn(function* (url: string) {
  const bytes = yield* downloadBytes(url);
  const directory = yield* Effect.acquireRelease(
    Effect.tryPromise(() => mkdtemp(join(tmpdir(), "desk-audio-"))),
    (path) =>
      Effect.tryPromise(() => rm(path, { recursive: true, force: true })).pipe(
        Effect.catch((error) =>
          Effect.logError("Could not remove audio workspace.", error),
        ),
      ),
  );
  const source = join(directory, "source");
  yield* Effect.tryPromise((signal) => writeFile(source, bytes, { signal }));
  const { common, format } = yield* Effect.tryPromise(() =>
    parseFile(source, { duration: true }),
  );
  if (!["MPEG", "MPEG-4", "WAVE", "FLAC"].includes(format.container ?? ""))
    return yield* new InvalidAudio({
      message: "Choose an MP3, M4A, WAV, or FLAC recording.",
    });
  if (!format.duration || format.duration > MAX_AUDIO_SECONDS)
    return yield* new InvalidAudio({
      message: "Audio must be 15 minutes or shorter.",
    });

  const { duration, playback, spectrum } = yield* transcode(directory);
  const s3 = yield* S3;
  return {
    playback,
    spectrum,
    manifest: {
      title: (
        common.title?.trim() ||
        titleFromUpload(url, s3.getPublicUrl("uploads/")) ||
        "Untitled recording"
      ).slice(0, 200),
      artist: (common.artist ?? "").slice(0, 200),
      duration,
      file: "track.mp3",
    },
  };
}, Effect.scoped);

type Recording = Effect.Success<ReturnType<typeof prepareRecording>>;

const stageRecording = Effect.fn(function* ({
  playback,
  spectrum,
  manifest,
}: Recording) {
  const s3 = yield* S3;
  const id = randomUUID();
  const upload = (file: string, bytes: Uint8Array, contentType: string) => {
    const key = `audio/${id}/${file}`;
    // Only undo writes we still own if publication fails.
    return Effect.acquireRelease(
      s3.putObject(key, bytes, { contentType, createOnly: true }),
      ({ ETag }, exit) =>
        Exit.isFailure(exit) && ETag
          ? Effect.ignore(s3.deleteCreatedObject(key, ETag))
          : Effect.void,
      { interruptible: true },
    ).pipe(
      Effect.flatMap(({ ETag }) =>
        ETag ? Effect.void : Effect.fail(new Error("Missing upload ETag.")),
      ),
    );
  };

  // Conditional creation of the playback file claims this ID.
  if (yield* s3.headObject(`audio/${id}/metadata.json`))
    return yield* Effect.fail(new Error("Recording already exists."));
  yield* upload("track.mp3", playback, "audio/mpeg");
  yield* upload("spectrum.bin", spectrum, "application/octet-stream");
  return { id, manifest };
});

// Keep rollback in scope through the final conditional write. Once it starts,
// wait for its outcome so interruption cannot delete a published track.
export const publishRecording = <E, R>(
  prepare: Effect.Effect<Recording, E, R>,
) =>
  Effect.uninterruptibleMask((restore) =>
    Effect.gen(function* () {
      const { id, manifest } = yield* restore(
        prepare.pipe(
          Effect.flatMap(stageRecording),
          Effect.timeout("270 seconds"),
        ),
      );
      yield* putManifest(id, manifest);
      return id;
    }).pipe(Effect.scoped),
  );

export const importAudioFromUrl = (url: string) =>
  publishRecording(prepareRecording(url));
