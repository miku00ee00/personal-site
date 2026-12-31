import { afterEach, expect, test, vi } from "vitest";

import { createLiveSpectrum } from "./live-spectrum.browser";

afterEach(() => vi.unstubAllGlobals());

test("shares one source across plays and samples the live frequency bins", async () => {
  const connect = vi.fn();
  const source = vi.fn(() => ({ connect }));
  const resume = vi.fn(async () => {});
  const suspend = vi.fn(async () => {});
  const close = vi.fn(async () => {});
  let level = 255;
  vi.stubGlobal(
    "AudioContext",
    class {
      state = "running";
      createMediaElementSource = source;
      resume = resume;
      suspend = suspend;
      close = close;
      createAnalyser() {
        return {
          context: { sampleRate: 48000 },
          frequencyBinCount: 2048,
          getByteFrequencyData: (data: Uint8Array) => {
            data[64] = level;
          },
        };
      }
    },
  );
  const spectrum = createLiveSpectrum();
  vi.stubGlobal("Audio", class {});
  const audio = new Audio();
  expect(spectrum.sample()).toBeUndefined();
  spectrum.start(audio);
  await Promise.resolve();
  const levels = spectrum.sample();
  expect(levels).toHaveLength(24);
  expect(levels?.[14]).toBe(1);
  spectrum.pause();
  spectrum.start(audio);
  await Promise.resolve();
  expect(source).toHaveBeenCalledExactlyOnceWith(audio);
  expect(resume).toHaveBeenCalledTimes(2);
  expect(suspend).toHaveBeenCalledOnce();
  level = 0;
  expect(spectrum.sample()).toEqual(new Float32Array(24));
  spectrum.dispose();
  expect(close).toHaveBeenCalledOnce();
  expect(spectrum.sample()).toBeUndefined();
});

test("allows native playback when Web Audio is unavailable", () => {
  vi.stubGlobal("AudioContext", undefined);
  vi.stubGlobal("Audio", class {});
  const spectrum = createLiveSpectrum();
  spectrum.start(new Audio());
  expect(spectrum.sample()).toBeUndefined();
  spectrum.pause();
  spectrum.dispose();
});
