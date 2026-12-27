export const poses = {
  glide: 1,
  leap: 3,
  stand: 4,
  crouch: 5,
  open: 6,
  bite: 7,
  peck: 8,
  full: 9,
  swallow: 10,
  happy: 11,
  climb: 12,
  dive: 13,
  win: 14,
  dizzy: 15,
};

const wingbeat = [0, 1, 2, 1];
export const flightFrame = (elapsedMs: number) =>
  wingbeat[Math.floor(elapsedMs / 90) % wingbeat.length];

export const loadSpriteSheet = async (src: string, columns: number) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  const cell = image.naturalWidth / columns;

  return (
    ctx: CanvasRenderingContext2D,
    frame: number,
    x: number,
    y: number,
    size: number,
    facing = 1,
    rotation = 0,
  ) => {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(facing, 1);
    if (rotation) ctx.rotate(rotation);
    ctx.imageSmoothingEnabled = false;
    const side = Math.round(size);
    ctx.drawImage(
      image,
      (frame % columns) * cell,
      Math.floor(frame / columns) * cell,
      cell,
      cell,
      -Math.round(side / 2),
      -Math.round(side / 2),
      side,
      side,
    );
    ctx.restore();
  };
};

export const loadBirdSprites = () => loadSpriteSheet("/hungry-bird.png", 4);
export type DrawBird = Awaited<ReturnType<typeof loadBirdSprites>>;
