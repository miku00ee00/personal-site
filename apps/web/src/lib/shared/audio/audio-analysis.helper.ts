import { clamp } from "es-toolkit";
import FFT from "fft.js";

export const ANALYSIS_SAMPLE_RATE = 11025;

const fps = 30;
const bands = 24;
const size = 1024;
const hann = Float64Array.from(
  { length: size },
  (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1)),
);
const edges = Array.from({ length: bands + 1 }, (_, i) =>
  Math.max(
    1,
    Math.round((45 * (5000 / 45) ** (i / bands) * size) / ANALYSIS_SAMPLE_RATE),
  ),
);

/** Generate the player's SP01 spectrum from FFmpeg's mono, little-endian PCM16. */
export const analyzeAudio = (pcm: Uint8Array) => {
  if (!pcm.byteLength || pcm.byteLength % 2)
    throw new Error("Invalid PCM16 audio.");
  const samples = new DataView(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  const duration = pcm.byteLength / 2 / ANALYSIS_SAMPLE_RATE;
  const frames = Math.ceil(duration * fps);
  const result = new Uint8Array(16 + frames * bands);
  const header = new DataView(result.buffer);
  header.setUint32(0, 0x53503031);
  header.setUint16(4, fps, true);
  header.setUint16(6, bands, true);
  header.setUint32(8, frames, true);
  header.setFloat32(12, duration, true);

  const fft = new FFT(size);
  const input = new Float64Array(size);
  const spectrum = new Float64Array(size * 2);
  for (let frame = 0; frame < frames; frame++) {
    const start = Math.round((frame / fps) * ANALYSIS_SAMPLE_RATE) - size / 2;
    for (let i = 0; i < size; i++) {
      const offset = (start + i) * 2;
      input[i] =
        offset >= 0 && offset < pcm.byteLength
          ? (samples.getInt16(offset, true) / 32768) * hann[i]
          : 0;
    }
    fft.realTransform(spectrum, input);

    for (let band = 0; band < bands; band++) {
      let peak = 0;
      const end = Math.max(edges[band] + 1, edges[band + 1]);
      for (let bin = edges[band]; bin < end; bin++) {
        const magnitude = Math.hypot(spectrum[2 * bin], spectrum[2 * bin + 1]);
        peak = Math.max(peak, (magnitude * 4) / size);
      }
      const level = clamp((20 * Math.log10(peak) + 65) / 65, 0, 1);
      result[16 + frame * bands + band] = Math.round(level * 255);
    }
  }
  return result;
};
