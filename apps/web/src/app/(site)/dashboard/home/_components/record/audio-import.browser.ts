import {
  UploadError,
  uploadObject,
} from "#dashboard/browser/file-transfer.browser";
import {
  MAX_AUDIO_BYTES,
  MAX_AUDIO_SECONDS,
  audioTypes,
  type Recording,
} from "#modules/audio/audio.schema";

const tooLarge = () => new UploadError("Audio must be 50 MiB or smaller.");

const fetchAudio = async (input: string) => {
  const url = URL.parse(input);
  if (
    !url ||
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new UploadError("Enter a direct HTTP or HTTPS audio URL.");
  const controller = new AbortController();
  try {
    const response = await fetch(url, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(60000)]),
    });
    if (!response.ok || !response.body) throw new Error();
    if (Number(response.headers.get("content-length")) > MAX_AUDIO_BYTES)
      throw tooLarge();
    const reader = response.body.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_AUDIO_BYTES) throw tooLarge();
      chunks.push(value);
    }
    return new Blob(chunks);
  } catch (error) {
    controller.abort();
    if (error instanceof UploadError) throw error;
    throw new UploadError(
      "Could not read this URL. Check cross-origin access or upload the file instead.",
    );
  }
};

export const audioExtension = (format: {
  container?: string;
  codec?: string;
  hasVideo?: boolean;
}): keyof typeof audioTypes => {
  const { container, codec, hasVideo } = format;
  if (!hasVideo) {
    if (container === "MPEG" && codec?.endsWith("Layer 3")) return "mp3";
    if (container === "WAVE" && codec === "PCM") return "wav";
    if (container === "FLAC" && codec === "FLAC") return "flac";
    if (codec === "MPEG-4/AAC") return "m4a";
  }
  throw new UploadError(
    "Choose an MP3, M4A (AAC), WAV (PCM), or FLAC recording.",
  );
};

// RIFF INFO sometimes carries UTF-8 bytes in fields parsed as Latin-1.
export const riffText = (value: string) => {
  if (/[^\x20-\xff]/.test(value)) return value;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from(value, (c) => c.charCodeAt(0)),
    );
  } catch {
    return value;
  }
};

export const importRecording = async (source: File | string) => {
  const original =
    typeof source === "string" ? await fetchAudio(source) : source;
  if (!original.size) throw new UploadError("The recording is empty.");
  if (original.size > MAX_AUDIO_BYTES) throw tooLarge();
  const [{ parseBlob }, { encode }] = await Promise.all([
    import("music-metadata"),
    import("#modules/base64-json.schema"),
  ]);
  const { common, format, native } = await parseBlob(original, {
    skipCovers: true,
    duration: true,
  }).catch(() => {
    throw new UploadError("Could not read the audio file.");
  });
  const extension = audioExtension(format);
  const { duration } = format;
  if (!duration || !Number.isFinite(duration) || duration < 0)
    throw new UploadError("Could not determine recording duration.");
  if (duration > MAX_AUDIO_SECONDS)
    throw new UploadError("Audio must be 15 minutes or shorter.");
  if (!new Audio().canPlayType(audioTypes[extension]))
    throw new UploadError("This browser cannot play the recording.");
  const name =
    typeof source === "string"
      ? ""
      : source.name.replace(/\.[^.]+$/, "").trim();
  const tag = (value = "") =>
    (extension === "wav" &&
    Object.hasOwn(native, "exif") &&
    native.exif.some((field) => field.value === value)
      ? riffText(value)
      : value
    ).trim();
  const recording: Recording = {
    title: (tag(common.title) || name || "Untitled recording").slice(0, 200),
    artist: tag(common.artist).slice(0, 200),
    duration,
  };
  await uploadObject(original, {
    path: `audio/${crypto.randomUUID()}.${extension}`,
    type: audioTypes[extension],
    metadata: { recording: encode(recording) },
  });
};
