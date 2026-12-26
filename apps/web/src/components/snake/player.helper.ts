import type { Direction, Snake } from "#wasm/snake";

import { defaults, nextSpeed, validSpeed } from "./options.helper";

export type SnakeStatus = {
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
  onChange: (status: SnakeStatus) => void,
) => {
  let manualSpeed = game.auto ? defaults.speed : initialSpeed;
  let autoSpeed = game.auto ? initialSpeed : defaults.speed;
  let paused = false;
  let elapsed = 0;
  const speed = () => (game.auto ? autoSpeed : manualSpeed);
  const stopped = () => paused || game.over;
  const status = (): SnakeStatus => ({
    auto: game.auto,
    paused,
    speed: speed(),
    score: game.score,
    over: game.over,
    won: game.won,
  });
  const changed = () => onChange(status());
  const setAuto = (auto: boolean) => {
    if (game.auto === auto) return;
    game.auto = auto;
    elapsed = 0;
    changed();
  };
  const setSpeed = (value: number) => {
    if (!validSpeed(value, game.auto))
      throw new RangeError("Invalid snake speed");
    if (value === speed()) return;
    if (game.auto) autoSpeed = value;
    else manualSpeed = value;
    changed();
  };
  const turn = (direction: keyof typeof Direction) => {
    const takingOver = game.auto;
    game.turn(directions[direction]);
    if (takingOver) {
      elapsed = 0;
      changed();
    }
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
    elapsed += ms * speed();
    if (elapsed < stepMs) return false;
    const score = game.score;
    while (elapsed >= stepMs && !game.over) {
      game.step(random());
      elapsed -= stepMs;
    }
    if (game.over || score !== game.score) changed();
    return true;
  };
  return {
    advance,
    controller: {
      get status() {
        return status();
      },
      turn,
      setSpeed,
      setAuto,
      changeSpeed: (delta: -1 | 1) =>
        setSpeed(nextSpeed(speed(), game.auto, delta)),
      pause: () => setPaused(true),
      resume: () => setPaused(false),
      reset,
    },
  };
};
