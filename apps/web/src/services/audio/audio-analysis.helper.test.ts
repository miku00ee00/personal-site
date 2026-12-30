import { expect, test } from "vitest";

import {
  readSpectrum,
  sampleSpectrum,
} from "#app/(site)/(public)/_components/record-player/spectrum.helper";

import { ANALYSIS_SAMPLE_RATE, analyzeAudio } from "./audio-analysis.helper";

test("preserves the player's spectrum format and levels for a 750 Hz tone", () => {
  const pcm = new Uint8Array(ANALYSIS_SAMPLE_RATE * 2);
  const view = new DataView(pcm.buffer);
  for (let i = 0; i < ANALYSIS_SAMPLE_RATE; i++) {
    const phase = (2 * Math.PI * 750 * i) / ANALYSIS_SAMPLE_RATE;
    view.setInt16(i * 2, Math.round(16384 * Math.sin(phase)), true);
  }
  const spectrum = readSpectrum(analyzeAudio(pcm).buffer);
  expect(spectrum).toMatchObject({
    fps: 30,
    bands: 24,
    frames: 30,
    duration: 1,
  });
  const levels = sampleSpectrum(spectrum, 0.5);
  expect(levels.indexOf(Math.max(...levels))).toBe(14);
  expect(levels[14]).toBeCloseTo(229 / 255, 5);
});

test("zero-pads short silent clips and rejects incomplete PCM samples", () => {
  const spectrum = readSpectrum(analyzeAudio(new Uint8Array(20)).buffer);
  expect(spectrum.frames).toBe(1);
  expect(spectrum.samples).toEqual(new Uint8Array(24));
  expect(() => analyzeAudio(new Uint8Array(1))).toThrow("Invalid PCM16 audio");
});
