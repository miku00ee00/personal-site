const bands = 24;

const createReader = (node: AnalyserNode) => {
  node.fftSize = 4096;
  node.minDecibels = -80;
  node.maxDecibels = -15;
  node.smoothingTimeConstant = 0.72;
  const bins = new Uint8Array(node.frequencyBinCount);
  const levels = new Float32Array(bands);
  const binWidth = node.context.sampleRate / node.fftSize;
  const edges = Array.from({ length: bands + 1 }, (_, i) =>
    Math.max(1, Math.round((45 * (5000 / 45) ** (i / bands)) / binWidth)),
  );
  return () => {
    node.getByteFrequencyData(bins);
    for (let band = 0; band < bands; band++) {
      const end = Math.max(edges[band] + 1, edges[band + 1]);
      let peak = 0;
      for (let i = edges[band]; i < end; i++) peak = Math.max(peak, bins[i]);
      levels[band] = peak / 255;
    }
    return levels;
  };
};

// A media element can be attached to only one source, even across track changes.
export const createLiveSpectrum = () => {
  let context: AudioContext | undefined;
  let read: ReturnType<typeof createReader> | undefined;
  const resume = async (audio: HTMLAudioElement) => {
    if (typeof AudioContext === "undefined") return;
    const current = (context ??= new AudioContext());
    await current.resume();
    if (read || context !== current || current.state !== "running") return;
    const analyser = current.createAnalyser();
    const sample = createReader(analyser);
    // Keep playback independent of the optional visualizer.
    const source = current.createMediaElementSource(audio);
    source.connect(current.destination);
    source.connect(analyser);
    read = sample;
  };
  return {
    start: (audio: HTMLAudioElement) => {
      void resume(audio).catch((error: unknown) =>
        console.warn("Audio visualization unavailable", error),
      );
    },
    sample: () => read?.(),
    pause: () => {
      void context?.suspend().catch(() => {});
    },
    dispose: () => {
      void context?.close().catch(() => {});
      context = undefined;
      read = undefined;
    },
  };
};
