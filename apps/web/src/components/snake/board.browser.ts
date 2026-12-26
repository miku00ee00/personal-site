import type * as bindings from "#wasm/snake";

import { defaultPalette, type SnakePalette } from "./palette";

type Bindings = Pick<typeof bindings, "Cell" | "Direction"> & {
  memory: WebAssembly.Memory;
};

export const createBoard = (
  ctx: CanvasRenderingContext2D,
  game: bindings.Snake,
  { memory, Cell, Direction }: Bindings,
  palette?: SnakePalette,
) => {
  let colors = { ...defaultPalette, ...palette };
  const { canvas } = ctx;
  const { width, height } = game;
  const angles = {
    [Direction.Up]: -Math.PI / 2,
    [Direction.Down]: Math.PI / 2,
    [Direction.Right]: 0,
    [Direction.Left]: Math.PI,
  };
  let unit = 1;
  let left = 0;
  let top = 0;

  // A bare canvas otherwise grows with its high-DPI drawing buffer.
  if (
    !canvas.style.width &&
    !canvas.style.height &&
    canvas.clientWidth === canvas.width
  ) {
    canvas.style.width = "100%";
  }
  canvas.style.aspectRatio ||= `${width} / ${height}`;
  const resize = () => {
    const scale = canvas.ownerDocument.defaultView?.devicePixelRatio ?? 1;
    const w = Math.round(canvas.clientWidth * scale);
    const h = Math.round(canvas.clientHeight * scale);
    if (!w || !h) return;
    canvas.width = w;
    canvas.height = h;
    unit = Math.min(w / width, h / height);
    left = Math.round((w - unit * width) / 2);
    top = Math.round((h - unit * height) / 2);
  };

  // A 12-pixel sprite grid keeps the eyes and fruit aligned at different sizes.
  const head = (x: number, y: number) => {
    ctx.save();
    ctx.translate(x + unit / 2, y + unit / 2);
    ctx.rotate(angles[game.direction]);
    ctx.scale(unit / 12, unit / 12);
    ctx.fillStyle = colors.head;
    ctx.fillRect(-6, -5, 11, 10);
    ctx.fillRect(-5, -6, 9, 12);
    ctx.fillRect(5, -4, 1, 8);
    ctx.fillStyle = colors.eyes;
    ctx.fillRect(1, -4, 2, 2);
    ctx.fillRect(1, 2, 2, 2);
    ctx.restore();
  };

  const apple = (x: number, y: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(unit / 12, unit / 12);
    ctx.fillStyle = colors.food;
    ctx.fillRect(1, 4, 10, 5);
    ctx.fillRect(2, 3, 8, 7);
    ctx.fillRect(3, 10, 6, 1);
    ctx.fillStyle = colors.highlight;
    ctx.fillRect(3, 4, 2, 2);
    ctx.fillStyle = colors.leaf;
    ctx.fillRect(6, 1, 3, 2);
    ctx.restore();
  };

  const draw = () => {
    // Another Wasm instance can grow memory between frames.
    const cells = new Uint8Array(memory.buffer, game.cells(), width * height);
    const side = Math.round(unit);
    const gap = Math.floor(unit / 14);
    const dot = Math.max(1, Math.round(unit / 15));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < cells.length; i++) {
      const x = left + Math.round((i % width) * unit);
      const y = top + Math.round(Math.floor(i / width) * unit);
      switch (cells[i]) {
        case Cell.Empty:
          ctx.fillStyle = colors.grid;
          ctx.fillRect(x + (side >> 1), y + (side >> 1), dot, dot);
          break;
        case Cell.Body:
          ctx.fillStyle = colors.body;
          ctx.fillRect(x + gap, y + gap, side - 2 * gap, side - 2 * gap);
          ctx.fillStyle = colors.shadow;
          ctx.fillRect(x + gap, y + side - 2 * gap, side - 2 * gap, gap);
          break;
        case Cell.Head:
          head(x, y);
          break;
        case Cell.Food:
          apple(x, y);
          break;
      }
    }
  };
  const setPalette = (next?: SnakePalette) => {
    colors = { ...defaultPalette, ...next };
    draw();
  };
  return { resize, draw, setPalette };
};
