import { loadWasm } from "#modules/wasm/loader.browser";

import { createBoard } from "./board.browser";
import { defaults, type SnakeOptions, validOptions } from "./options.helper";
import type { SnakePalette } from "./palette";
import { createPlayer, random, type SnakeStatus } from "./player.helper";

type Options = SnakeOptions & {
  palette?: SnakePalette;
  signal?: AbortSignal;
  onChange?: (status: SnakeStatus) => void;
};

export const createSnake = async (
  canvas: HTMLCanvasElement,
  options: Options = {},
) => {
  const { width, height, auto, speed, signal, onChange } = {
    ...defaults,
    ...options,
  };
  if (!validOptions({ width, height, auto, speed }))
    throw new RangeError("Invalid snake options");
  signal?.throwIfAborted();
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");
  const wasm = await loadWasm(import("#wasm/snake"));
  signal?.throwIfAborted();
  const game = new wasm.Snake(width, height, random());
  game.auto = auto;
  let palette = options.palette;
  const board = createBoard(ctx, game, wasm, palette);
  const page = canvas.ownerDocument;
  let visible = true;
  let running = true;
  let disposed = false;
  let frame: number | undefined;
  let last = 0;

  const sync = () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    if (disposed || page.hidden || !visible || !running) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const { controller, advance } = createPlayer(
    game,
    wasm.Direction,
    speed,
    (status) => {
      const active = !status.paused && !status.over;
      if (running !== active) {
        running = active;
        sync();
      }
      onChange?.(status);
    },
  );
  const tick = (now: number) => {
    frame = undefined;
    // Bound catch-up work after a long main-thread stall.
    const moved = advance(Math.min(250, Math.max(0, now - last)));
    last = now;
    if (disposed) return;
    if (moved) board.draw();
    if (running) frame = requestAnimationFrame(tick);
  };
  const resize = () => {
    if (disposed) return;
    board.resize();
    board.draw();
  };
  const sizes = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const destroy = () => {
    if (disposed) return;
    disposed = true;
    sync();
    sizes.disconnect();
    visibility.disconnect();
    page.removeEventListener("visibilitychange", sync);
    signal?.removeEventListener("abort", destroy);
    game.free();
  };

  sizes.observe(canvas);
  visibility.observe(canvas);
  page.addEventListener("visibilitychange", sync);
  signal?.addEventListener("abort", destroy, { once: true });
  resize();
  sync();
  return {
    ...controller,
    setPalette: (next?: SnakePalette) => {
      if (disposed || palette === next) return;
      palette = next;
      board.setPalette(next);
    },
    get status() {
      return controller.status;
    },
    reset: () => {
      controller.reset();
      board.draw();
      sync();
    },
    destroy,
  };
};

export type SnakeGame = Awaited<ReturnType<typeof createSnake>>;
