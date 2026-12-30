import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

import {
  ANALYSIS_SAMPLE_RATE,
  analyzeAudio,
} from "#/services/audio/audio-analysis.helper";
import {
  putManifest,
  readAsset,
  readManifest,
} from "#/services/audio/manifest.service";

import { uploadMissing } from "../sync-audio";

const recording = {
  title: "Four seconds of pink noise",
  artist: "Sound check",
  duration: 4,
  file: "track.wav",
};
const noise = async () => {
  const id = "pink-noise";
  const existing = await readManifest(id);
  if (existing !== null && !isDeepStrictEqual(existing, recording))
    throw new Error(`Conflicting manifest: ${id}`);
  if (existing && (await readAsset(id))) return;
  const dir = await mkdtemp(join(tmpdir(), "site-seed-"));
  try {
    const wav = join(dir, recording.file);
    const pcm = execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-f",
      "lavfi",
      "-i",
      `anoisesrc=color=pink:amplitude=0.06:duration=${recording.duration}:seed=37:sample_rate=${ANALYSIS_SAMPLE_RATE}`,
      "-c:a",
      "pcm_s16le",
      wav,
      "-f",
      "s16le",
      "pipe:1",
    ]);
    await uploadMissing(`audio/${id}/${recording.file}`, "audio/wav", () =>
      readFile(wav),
    );
    await uploadMissing(
      `audio/${id}/spectrum.bin`,
      "application/octet-stream",
      async () => analyzeAudio(pcm),
    );
    if (!existing) await putManifest(id, recording);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
};

export const syncSamples = async () => {
  await noise();
  const sample = (
    file: string,
    type: string,
    load: () => Promise<Uint8Array>,
  ) => uploadMissing(`samples/${file}`, type, load);
  const text = (name: string, body: string) =>
    sample(name, "text/plain; charset=utf-8", async () => Buffer.from(body));
  for (const name of [
    "lumi-reading.avif",
    "hungry-bird.png",
    "apple-touch-icon.png",
  ]) {
    await sample(
      name,
      name.endsWith(".avif") ? "image/avif" : "image/png",
      () => readFile(new URL(`../../apps/web/public/${name}`, import.meta.url)),
    );
  }
  await sample("motion.webm", "video/webm", async () =>
    execFileSync("ffmpeg", [
      "-loglevel",
      "error",
      "-f",
      "lavfi",
      "-i",
      "testsrc2=size=320x180:rate=12:duration=2",
      "-c:v",
      "libvpx",
      "-threads",
      "1",
      "-f",
      "webm",
      "pipe:1",
    ]),
  );
  await sample("timetable.csv", "text/csv", async () =>
    Buffer.from(
      "Stop,Weekday,Sunday\nPier,07:15,08:30\nLibrary,07:27,08:42\nMill,07:45,09:00\n",
    ),
  );
  await text(
    "雨上がり #1 + 100%.txt",
    "雨が上がった。駅の時計が五分遅れている。\n",
  );
  for (const size of [1023, 1024, 1025])
    await text(`${size}.txt`, "x".repeat(size));
  // Keep the 31st object on page two of the file browser.
  for (let day = 1; day <= 22; day++) {
    const date = `2025-04-${String(day).padStart(2, "0")}`;
    await text(
      `${date}.txt`,
      `${date}\nMorning count at the pier\n${(day * 7) % 23} swallows\n`,
    );
  }
};
