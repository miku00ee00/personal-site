export type BirdOptions = {
  width?: number;
  height?: number;
  auto?: boolean;
  speed?: number;
};

export const defaults = { width: 16, height: 12, auto: false, speed: 1 };
export const maxSpeed = 128;
const speeds = [
  0.5,
  0.75,
  1,
  1.5,
  2,
  3,
  4,
  6,
  8,
  12,
  16,
  24,
  32,
  48,
  64,
  96,
  maxSpeed,
];

export const validSpeed = (speed: number) =>
  Number.isFinite(speed) && speed >= 0.5 && speed <= maxSpeed;

export const validOptions = ({ width, height, speed }: Required<BirdOptions>) =>
  Number.isInteger(width) &&
  width >= 8 &&
  width <= 32 &&
  Number.isInteger(height) &&
  height >= 6 &&
  height <= 20 &&
  validSpeed(speed);

export const nextSpeed = (speed: number, delta: -1 | 1) =>
  (delta < 0
    ? speeds.findLast((value) => value < speed)
    : speeds.find((value) => value > speed)) ?? speed;
