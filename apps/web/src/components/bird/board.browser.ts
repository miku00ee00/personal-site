import type * as bindings from "#wasm/snake";

import { defaultPalette, type BirdPalette } from "./palette.const";
import { flightFrame, poses, type DrawBird } from "./sprites.browser";

type Bindings = Pick<typeof bindings, "Cell" | "Direction"> & {
  memory: WebAssembly.Memory;
};

const biteDuration = 190;

const east = 1;
const south = 2;
const west = 4;
const north = 8;
const cookie = east | south | west | north;

// Cookie, straight, bend and fringe. Rotate each scarf tile into its edge masks.
const sprites = [
  "................ ................ ................ ................",
  ".....wwwwww..... ................ ................ ................",
  "...wwiiiiiifw... ssssssssssssssss .......sssssssss ...ssiittiisssss",
  "..wiiiffffeefw.. tttttttttttttttt .....ssttttttttt .ttttiittiittttt",
  "..wiieefffeefw.. tttttttttttttttt ....sttttttttttt .ssttiittiittttt",
  ".wiffeefffffffw. tlttlttttlttlttt ...stttttlttlttt ...ttiittiittltt",
  ".wifffffffffffw. ttllttttttlltttt ...sttttttlltttt tttttiittiitttll",
  ".wiffffeefffffw. tttttttttttttttt ..stttlttttttttt sssttiittiittttt",
  ".wiffffeeffeefw. tttttttttttttttt ..sttltttttttttt ...ttiittiittttt",
  ".wffeffffffeefw. tttttlttlttttltt ..sttltttttttltt .ttttiittiittttt",
  ".wfeefffffffffw. ttttttllttttttll ..stttltttttttll .ssstiittiittttt",
  "..wffffeefffww.. tttttttttttttttt ..sttttttllttttt ...ttiittiittttt",
  "..wwfffeeffwww.. tttttttttttttttt ..stttttltlttsss tttttiittiittttt",
  "...wwwffffwww... ssssssssssssssss ..stttttttttss.. sssssiittiisssss",
  ".....wwwwww..... ................ ..stttttttttts.. ................",
  "................ ................ ..stttttttttts.. ................",
].map((row) => row.split(" "));
const tile = sprites.length;
const rotations = [
  [cookie],
  [west | east, north | south],
  [east | south, south | west, west | north, north | east],
  [east, south, west, north],
];

const paintSprites = (
  sheet: HTMLCanvasElement,
  colors: typeof defaultPalette,
) => {
  const pen = sheet.getContext("2d");
  if (!pen) throw new Error("Canvas 2D unavailable");
  const ink: Record<string, string> = {
    w: colors.crust,
    e: colors.chocolate,
    t: colors.scarf,
    s: colors.shadow,
    f: colors.cookie,
    i: colors.highlight,
    l: colors.stitch,
  };
  pen.clearRect(0, 0, sheet.width, sheet.height);
  for (const [sprite, variants] of rotations.entries()) {
    for (const [turns, slot] of variants.entries()) {
      pen.save();
      pen.translate((slot + 0.5) * tile, tile / 2);
      pen.rotate((turns * Math.PI) / 2);
      for (const [y, row] of sprites.entries()) {
        for (let x = 0; x < tile; x++) {
          const color = ink[row[sprite][x]];
          if (!color) continue;
          pen.fillStyle = color;
          pen.fillRect(x - tile / 2, y - tile / 2, 1, 1);
        }
      }
      pen.restore();
    }
  }
};

export const createBoard = (
  ctx: CanvasRenderingContext2D,
  game: bindings.Snake,
  { memory, Cell, Direction }: Bindings,
  drawBird: DrawBird,
  palette?: BirdPalette,
) => {
  let colors = { ...defaultPalette, ...palette };
  const { canvas } = ctx;
  const { width, height } = game;
  const sheet = canvas.ownerDocument.createElement("canvas");
  sheet.width = tile * (cookie + 1);
  sheet.height = tile;
  paintSprites(sheet, colors);
  const reducedMotion = canvas.ownerDocument.defaultView?.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );
  let elapsed = 0;
  let lastBite = -Infinity;
  let score = game.score;
  let pose = poses.glide;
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
    ctx.imageSmoothingEnabled = false;
    unit = Math.min(w / width, h / height);
    left = Math.round((w - unit * width) / 2);
    top = Math.round((h - unit * height) / 2);
  };

  const drawTile = (cell: number, slot: number) => {
    const column = cell % width;
    const row = Math.floor(cell / width);
    const x = left + Math.round(column * unit);
    const y = top + Math.round(row * unit);
    // Round shared edges so the scarf has no one-pixel gaps.
    const w = left + Math.round((column + 1) * unit) - x;
    const h = top + Math.round((row + 1) * unit) - y;
    ctx.drawImage(sheet, slot * tile, 0, tile, tile, x, y, w, h);
  };

  const toward = (from: number, to: number) => {
    const dx = (to % width) - (from % width);
    if (dx) return (width + dx) % width === 1 ? east : west;
    return (height + (to - from) / width) % height === 1 ? south : north;
  };

  const draw = () => {
    // Another Wasm instance can grow memory between frames.
    const cells = new Uint8Array(memory.buffer, game.cells(), width * height);
    const trail = new Uint32Array(memory.buffer, game.trail(), game.score + 3);
    const dot = Math.max(1, Math.round(unit / 15));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = colors.grid;
    for (let i = 0; i < cells.length; i++) {
      if (cells[i] === Cell.Empty) {
        const x = left + Math.floor(((i % width) + 0.5) * unit);
        const y = top + Math.floor((Math.floor(i / width) + 0.5) * unit);
        ctx.fillRect(x, y, dot, dot);
      } else if (cells[i] === Cell.Food) {
        drawTile(i, cookie);
      }
    }
    // Only consecutive indices connect, even when the trail folds back on itself.
    for (let i = 1; i < trail.length; i++) {
      const cell = trail[i];
      let mask = toward(cell, trail[i - 1]);
      if (i + 1 < trail.length) mask |= toward(cell, trail[i + 1]);
      drawTile(cell, mask);
    }
    const head = trail[0];
    const x = left + ((head % width) + 0.5) * unit;
    const y = top + (Math.floor(head / width) + 0.5) * unit;
    const { direction } = game;
    const facing = direction === Direction.Left ? -1 : 1;
    let rotation = 0;
    if (pose === poses.bite || pose === poses.full) {
      if (direction === Direction.Up) rotation = -Math.PI / 2;
      if (direction === Direction.Down) rotation = Math.PI / 2;
    }
    drawBird(ctx, pose, x, y, unit * 1.14, facing, rotation);
  };
  // Wingbeats and bites use visible time, independent of the simulation speed.
  const animate = (ms: number, moved: boolean) => {
    elapsed += ms;
    if (moved && game.score > score && elapsed - lastBite >= biteDuration)
      lastBite = elapsed;
    score = game.score;
    const next = currentPose();
    if (!moved && next === pose) return;
    pose = next;
    draw();
  };
  const currentPose = () => {
    if (game.over) return game.won ? poses.win : poses.dizzy;
    if (!reducedMotion?.matches) {
      if (elapsed - lastBite < 100) return poses.bite;
      if (elapsed - lastBite < biteDuration) return poses.full;
    }
    if (game.direction === Direction.Up) return poses.climb;
    if (game.direction === Direction.Down) return poses.dive;
    return reducedMotion?.matches ? poses.glide : flightFrame(elapsed);
  };
  const reset = () => {
    lastBite = -Infinity;
    elapsed = 0;
    animate(0, true);
  };
  const setPalette = (next?: BirdPalette) => {
    colors = { ...defaultPalette, ...next };
    paintSprites(sheet, colors);
    draw();
  };
  return { resize, draw, animate, reset, setPalette };
};
