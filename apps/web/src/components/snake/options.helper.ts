export type SnakeOptions = {
  width?: number;
  height?: number;
  auto?: boolean;
  speed?: number;
};

export const defaults = { width: 16, height: 12, auto: false, speed: 1 };
export const maxAutoSpeed = 128;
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
  maxAutoSpeed,
];

export const validSpeed = (speed: number, auto: boolean) =>
  Number.isFinite(speed) && speed >= 0.5 && speed <= (auto ? maxAutoSpeed : 4);

export const validOptions = ({
  width,
  height,
  speed,
  auto,
}: Required<SnakeOptions>) =>
  Number.isInteger(width) &&
  width >= 8 &&
  width <= 32 &&
  Number.isInteger(height) &&
  height >= 6 &&
  height <= 20 &&
  validSpeed(speed, auto);

export const nextSpeed = (speed: number, auto: boolean, delta: -1 | 1) =>
  (delta < 0
    ? speeds.findLast((value) => value < speed)
    : speeds.find((value) => value > speed && validSpeed(value, auto))) ??
  speed;
