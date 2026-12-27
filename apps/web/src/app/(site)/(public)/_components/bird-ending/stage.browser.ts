export type Point = { x: number; y: number };
export const mix = (from: number, to: number, at: number) =>
  from + (to - from) * at;
export const progress = (value: number, from: number, to: number) =>
  Math.max(0, Math.min(1, (value - from) / (to - from)));
export const arc = (p: number) => 4 * p * (1 - p);
export const smooth = (p: number) => p * p * (3 - 2 * p);

const colors = ["#dca357", "#edb58b", "#8cb674", "#f6dc94"];
const fragments = ["#202820", "#434d42", "#94af99", "#f2ecc5"];

const surface = (canvas: HTMLCanvasElement) => {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const dpr = Math.min(2, devicePixelRatio);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.scale(dpr, dpr);
  return { ctx, width, height };
};

// The broken glass stays attached to the case while the bird flies off.
export const prepareGlass = (canvas: HTMLCanvasElement) => {
  const { ctx, width, height } = surface(canvas);
  const k = Math.min(width * 0.39, height * 0.48, 154);
  ctx.translate(width / 2, height / 2);
  ctx.scale(k, k);
  const point = (angle: number, r: number) =>
    ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r * 0.82);
  return (crack: number, hole: number) => {
    ctx.clearRect(-2, -2, 4, 4);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 1.2 * crack, 0, 2 * Math.PI);
    ctx.clip();
    ctx.beginPath();
    for (let i = 0; i < 9; ++i) {
      const angle = (i * Math.PI * 2) / 9 + 0.2;
      const offset = i % 2 ? -0.19 : 0.18;
      ctx.moveTo(0, 0);
      point(angle, 0.32);
      point(angle + offset, 0.51);
      point(angle + 0.08, 0.65 + (i % 4) * 0.12);
      point(angle + offset, 0.51);
      point(angle + 2 * offset, 0.67);
    }
    ctx.strokeStyle = "#c6dec3b0";
    ctx.lineWidth = 1.3 / k;
    ctx.stroke();
    if (hole) {
      ctx.beginPath();
      for (let i = 0; i < 18; ++i)
        point((i * Math.PI) / 9, hole * (i % 2 ? 0.41 : 0.28));
      ctx.closePath();
      ctx.fillStyle = "#080c09";
      ctx.fill();
      ctx.lineWidth = 2.5 / k;
      ctx.strokeStyle = "#a1b397";
      ctx.stroke();
    }
    ctx.restore();
  };
};

export const createStage = (canvas: HTMLCanvasElement, signal: AbortSignal) => {
  const viewport = surface(canvas);
  const { ctx, width } = viewport;
  // Keep pixels aligned with the page as mobile browser controls slide away.
  const resize = new ResizeObserver(() => {
    if (viewport.height !== canvas.clientHeight)
      viewport.height = surface(canvas).height;
  });
  resize.observe(canvas);
  signal.addEventListener("abort", () => resize.disconnect(), { once: true });
  const shadow = ({ x, y }: Point, size: number, lift: number) => {
    ctx.beginPath();
    ctx.ellipse(
      x,
      y + lift + size * 0.385,
      size * 0.31,
      size * 0.038,
      0,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = "#19291f22";
    ctx.fill();
  };

  const burst = ({ x, y }: Point, radius: number, t: number, glass = false) => {
    if (t <= 0 || t >= 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    for (let i = 0; i < (glass ? 34 : 10); i++) {
      const angle = i * 2.4;
      const distance =
        radius * (0.08 + 0.92 * (2 * t - t * t)) * (1 - (i % 5) / 9);
      const u = Math.round(x + Math.cos(angle) * distance);
      const v = Math.round(
        y + Math.sin(angle) * distance + radius * (t * t - 0.55 * t),
      );
      const r = Math.ceil((1 - t) * ((glass ? 5 : 2) + (i % 3)));
      ctx.fillStyle = (glass ? fragments : colors)[i % 4];
      if (glass) {
        ctx.save();
        ctx.translate(u, v);
        ctx.rotate(angle + (i % 2 ? 5 : -4) * t);
        ctx.fillRect(-r, -r, r * 2, r * 1.6);
        ctx.fillStyle = "#d9ead2";
        ctx.fillRect(-r, -r, 2 * r, 1);
        ctx.restore();
      } else if (i % 3 === 0) {
        ctx.fillRect(u - 2 * r, v - 1, 4 * r, 2);
        ctx.fillRect(u - 1, v - 2 * r, 2, 4 * r);
        ctx.fillStyle = "#ffefcb";
        ctx.fillRect(u - 1, v - 1, 2, 2);
      } else ctx.fillRect(u - r, v - r, r * 2, r * 2);
    }
    ctx.restore();
  };

  const sip = (cup: Point, beak: Point, t: number) => {
    for (let i = 0; i < 15; i++) {
      const p = progress(t, i * 0.024, 0.26 + i * 0.024);
      if (!p || p === 1) continue;
      const x = mix(cup.x, beak.x, p);
      const y = mix(cup.y, beak.y, p) - arc(p) * 36;
      ctx.fillStyle = "#684031";
      ctx.fillRect(x - 4, y - 4, 8, 8);
      ctx.fillStyle = "#d79961";
      ctx.fillRect(x - 2, y - 3, 5, 2);
    }
  };

  const pages = (book: Point, beak: Point, t: number) => {
    for (let i = 0; i < 9; i++) {
      const p = progress(t, i * 0.03, 0.67 + i * 0.037);
      if (!p || p === 1) continue;
      const spread = arc(p);
      const x = mix(book.x, beak.x, p) + spread * 124 * Math.cos(i * 2.4);
      const y = mix(book.y, beak.y, p) - spread * 138 * Math.sin(i * 2.4);
      const k = spread * (0.64 + (i % 3) * 0.2);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(i + p * Math.PI * (i % 2 ? 1 : -1));
      ctx.scale(k, k * (0.68 + 0.32 * Math.cos(11 * p + i)));
      ctx.fillStyle = "#fff4d9";
      ctx.strokeStyle = "#ad8864";
      ctx.fillRect(-14, -19, 28, 38);
      ctx.strokeRect(-14, -19, 28, 38);
      ctx.fillStyle = "#bd9e78";
      for (let j = 0; j < 4; j++)
        ctx.fillRect(-9, j * 5 - 11, j === 3 ? 10 : 18, 1.3);
      ctx.restore();
    }
  };

  const crumbs = (point: Point, beak: Point, t: number) => {
    if (t < 0.2 || t >= 1.1) return;
    for (let j = 0; j < 7; j++) {
      const p = progress(t, 0.2 + j * 0.04, 0.85 + j * 0.04);
      if (!p || p === 1) continue;
      const x = mix(point.x + (j - 3) * 10, beak.x, p);
      const y = mix(point.y, beak.y, p) + 35 * arc(p) * Math.sin(j);
      ctx.fillStyle = j % 2 ? "#77aa83" : "#d8a155";
      ctx.fillRect(x, y, 3, 3);
    }
  };

  return {
    ctx,
    width,
    get height() {
      return viewport.height;
    },
    shadow,
    burst,
    sip,
    pages,
    crumbs,
    clear: () => ctx.clearRect(0, 0, width, viewport.height),
  };
};
