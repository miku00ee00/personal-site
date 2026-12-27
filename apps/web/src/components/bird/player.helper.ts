import type { Direction, Snake } from "#wasm/snake";

import { nextSpeed, validSpeed } from "./options.helper";

export type BirdStatus = {
  auto: boolean;
  paused: boolean;
  speed: number;
  score: number;
  over: boolean;
  won: boolean;
};

export const random = () => Math.floor(Math.random() * 2 ** 32);
const stepMs = 220;

export const createPlayer = (
  game: Snake,
  directions: typeof Direction,
  initialSpeed: number,
  onChange: (status: BirdStatus) => void,
  onWin?: () => void,
) => {
  let speed = initialSpeed;
  let paused = false;
  let elapsed = 0;
  const stopped = () => paused || game.over;
  const status = (): BirdStatus => ({
    auto: game.auto,
    paused,
    speed,
    score: game.score,
    over: game.over,
    won: game.won,
  });
  const changed = () => onChange(status());
  const setAuto = (auto: boolean) => {
    if (game.auto === auto) return;
    game.auto = auto;
    changed();
  };
  const setSpeed = (value: number) => {
    if (!validSpeed(value)) throw new RangeError("Invalid Hungry Bird speed");
    if (value === speed) return;
    speed = value;
    changed();
  };
  const setPaused = (value: boolean) => {
    if (game.over || paused === value) return;
    paused = value;
    changed();
  };
  const reset = () => {
    game.reset(random());
    elapsed = 0;
    paused = false;
    changed();
  };
  // Simulation time is independent of the display's refresh rate.
  const advance = (ms: number) => {
    if (stopped()) return false;
    elapsed += ms * speed;
    if (elapsed < stepMs) return false;
    const score = game.score;
    while (elapsed >= stepMs && !game.over) {
      game.step(random());
      elapsed -= stepMs;
    }
    if (game.over || score !== game.score) {
      const won = game.won;
      changed();
      if (won) onWin?.();
    }
    return true;
  };
  return {
    advance,
    controller: {
      get status() {
        return status();
      },
      turn: (direction: keyof typeof Direction) =>
        game.turn(directions[direction]),
      setSpeed,
      setAuto,
      changeSpeed: (delta: -1 | 1) => setSpeed(nextSpeed(speed, delta)),
      pause: () => setPaused(true),
      resume: () => setPaused(false),
      reset,
    },
  };
};
