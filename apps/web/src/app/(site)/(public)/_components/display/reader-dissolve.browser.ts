// Work in a fixed 2x grid, with room around the silhouette for escaping sparks.
const width = 216;
const height = 324;
const step = 6;

export const readerDissolve = (
  image: HTMLImageElement,
  canvas: HTMLCanvasElement,
) => {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;
  canvas.width = width * 2;
  canvas.height = height * 2;
  const cols = width / step;
  const rows = height / step;
  ctx.drawImage(image, 0, 0, cols, rows);
  const pixels = ctx.getImageData(0, 0, cols, rows).data;
  ctx.translate(width / 2, height / 2);
  const star = new Path2D(
    "M0 -1Q.08 -.1 .8 0Q.08 .1 0 1Q-.08 .1 -.8 0Q-.08 -.1 0 -1",
  );

  // Replay the same paths backwards, even when zoom changes mid-spell.
  let seed = 42;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const tiles = Array.from({ length: cols * rows }, (_, index) => {
    const x = (index % cols) * step;
    const y = Math.floor(index / cols) * step;
    const i = index * 4;
    return {
      x,
      y,
      start:
        (y / height) * 0.5 +
        random() * 0.075 +
        0.017 * (1 + Math.sin(x / 31 + y / 40)),
      life: 0.3 + random() * 0.09,
      dx: (random() - 0.55) * 156,
      // Curl toward the bezel so sparks stay in view as the screen rises.
      dy: (height * 0.64 - y) * 0.85 + (random() - 0.5) * 120,
      size: 1 + random() * 2.5,
      sparkle: random() < 0.045,
      color:
        pixels[i + 3] < 72
          ? null
          : random() < 0.24
            ? "#ffd888"
            : pixels[i] > 148
              ? "#fff9ee"
              : "#be9aff",
    };
  });

  return (progress: number) => {
    ctx.clearRect(-width / 2, -height / 2, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, width, height);
    ctx.globalCompositeOperation = "destination-out";
    for (const tile of tiles) {
      if (progress <= tile.start) continue;
      ctx.globalAlpha = Math.min(1, (progress - tile.start) / 0.055);
      ctx.fillRect(tile.x, tile.y, step, step);
    }
    ctx.globalCompositeOperation = "source-over";
    for (const tile of tiles) {
      const t = (progress - tile.start) / tile.life;
      if (!tile.color || t <= 0 || t >= 1) continue;
      const shimmer = Math.sin(t * Math.PI);
      const x =
        tile.x +
        step / 2 +
        tile.dx * t +
        12 * shimmer * Math.sin(t * 5 + tile.y / 28);
      const y = tile.y + step / 2 + tile.dy * t * (2 - t);
      ctx.globalAlpha = Math.min(1, t * 8) * (1 - t * t);
      ctx.fillStyle = tile.color;
      if (tile.sparkle) {
        const radius = (8 + tile.size * 3) * shimmer;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(radius, radius);
        ctx.shadowColor = tile.color;
        ctx.shadowBlur = 7;
        ctx.fill(star);
        ctx.restore();
      } else {
        const r = tile.size * (1 - t * 0.6);
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    ctx.globalAlpha = 1;
  };
};
