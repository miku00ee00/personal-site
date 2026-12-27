import { readFile } from "node:fs/promises";

import { beforeAll, expect, test, vi } from "vitest";

import { Direction, initSync, Snake } from "#wasm/snake";

import { defaults } from "./options.helper";
import { createPlayer } from "./player.helper";

beforeAll(async () => {
  const binary = await readFile("../../packages/snake-wasm/pkg/index_bg.wasm");
  initSync({ module: binary });
});

test.each([false, true])("both modes default to 1×, auto = %s", (auto) => {
  using game = new Snake(16, 12, 0);
  game.auto = auto;
  const { controller } = createPlayer(game, Direction, defaults.speed, vi.fn());
  expect(controller.status.speed).toBe(1);
  controller.setAuto(!auto);
  expect(controller.status.speed).toBe(1);
});

test("switching modes only changes auto, even partway through a paused step", () => {
  using game = new Snake(8, 6, 26);
  const notify = vi.fn();
  const { controller, advance } = createPlayer(game, Direction, 2, notify);
  expect(advance(165)).toBe(true);
  expect(controller.status.score).toBe(1);
  controller.pause();
  const before = controller.status;
  const direction = game.direction;
  controller.setAuto(true);
  expect(controller.status).toEqual({ ...before, auto: true });
  notify.mockClear();
  controller.setAuto(true);
  for (const key of ["Up", "Down", "Right", "Left"] as const)
    controller.turn(key);
  expect(notify).not.toHaveBeenCalled();
  expect(game.direction).toBe(direction);
  expect(advance(5000)).toBe(false);
  controller.setAuto(false);
  expect(controller.status).toEqual(before);
  expect(game.direction).toBe(direction);
  controller.turn("Up");
  expect(game.direction).toBe(Direction.Up);
  controller.resume();
  expect(advance(54)).toBe(false);
  expect(advance(1)).toBe(true);
});

test.each([true, false])(
  "speed is shared across modes and reset, auto = %s",
  (auto) => {
    using game = new Snake(13, 9, 0);
    game.auto = auto;
    const { controller, advance } = createPlayer(
      game,
      Direction,
      2.25,
      vi.fn(),
    );
    controller.changeSpeed(1);
    expect(controller.status.speed).toBe(3);
    controller.setAuto(!auto);
    expect(controller.status.speed).toBe(3);
    controller.setSpeed(64);
    controller.changeSpeed(1);
    expect(controller.status.speed).toBe(96);
    controller.changeSpeed(1);
    controller.changeSpeed(1);
    expect(controller.status.speed).toBe(128);
    expect(() => controller.setSpeed(129)).toThrow(RangeError);
    controller.setAuto(auto);
    controller.pause();
    controller.reset();
    expect(controller.status).toMatchObject({
      auto,
      paused: false,
      speed: 128,
      score: 0,
    });
    expect([game.width, game.height]).toEqual([13, 9]);
    expect(advance(1)).toBe(false);
    expect(advance(1)).toBe(true);
  },
);

test("only changed frames draw and only score or control changes notify the UI", () => {
  using game = new Snake(16, 12, 0);
  const notify = vi.fn();
  const { controller, advance } = createPlayer(game, Direction, 1, notify);
  expect(advance(219)).toBe(false);
  expect(advance(1)).toBe(true);
  expect(notify).not.toHaveBeenCalled();
  controller.setSpeed(0.5);
  controller.changeSpeed(-1);
  expect(controller.status.speed).toBe(0.5);
  expect(advance(439)).toBe(false);
  expect(advance(1)).toBe(true);
  expect(notify).toHaveBeenCalledTimes(1);
});

test("hitting the body ends the round without a victory", () => {
  // Place two cookies straight ahead to grow long enough to collide.
  using game = new Snake(8, 6, 26);
  game.step(26);
  game.step(0);
  const won = vi.fn();
  const { controller, advance } = createPlayer(
    game,
    Direction,
    1,
    vi.fn(),
    won,
  );
  for (const direction of ["Up", "Left", "Down"] as const) {
    controller.turn(direction);
    advance(220);
  }
  expect(controller.status).toMatchObject({ over: true, won: false });
  expect(won).not.toHaveBeenCalled();
});

test("128× takes multiple steps per frame and stops immediately on victory", () => {
  using game = new Snake(8, 6, 0);
  game.auto = true;
  const notify = vi.fn();
  const won = vi.fn();
  const { controller, advance } = createPlayer(
    game,
    Direction,
    128,
    notify,
    won,
  );
  expect(advance((220 * 48) / 128)).toBe(true);
  expect(controller.status.score).toBeGreaterThan(0);
  expect(notify).toHaveBeenCalledTimes(1);
  expect(won).not.toHaveBeenCalled();
  expect(advance(10000)).toBe(true);
  expect(controller.status).toMatchObject({ won: true, over: true, score: 45 });
  expect(advance(100)).toBe(false);
  controller.changeSpeed(-1);
  expect(won).toHaveBeenCalledTimes(1);
  controller.reset();
  expect(advance(1)).toBe(false);
  expect(advance(3)).toBe(true);
  advance(10000);
  expect(won).toHaveBeenCalledTimes(2);
});
