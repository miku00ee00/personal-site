export const counterStart = (snapshot: number) => Math.max(0, snapshot - 50);

export const counterSteps = (from: number, to: number) => {
  const delta = to - from;
  const steps = Math.min(Math.abs(delta), 12);
  return Array.from({ length: steps }, (_, index) => {
    const progress = (index + 1) / steps;
    return {
      value: from + Math.round(delta * progress),
      // Spread the last few ticks out and finish within 600 ms.
      at: Math.round(steps * (20 * progress + 30 * progress ** 3)),
    };
  });
};
