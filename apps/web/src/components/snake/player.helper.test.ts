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

test("the two speed settings survive manual takeover, pause and reset", () => {
  using game = new Snake(13, 9, 0);
  const { controller, advance } = createPlayer(game, Direction, 2.25, vi.fn());
  controller.changeSpeed(1);
  expect(controller.status.speed).toBe(3);
  controller.setSpeed(4);
  controller.changeSpeed(1);
  expect(controller.status.speed).toBe(4);
  expect(() => controller.setSpeed(4.1)).toThrow(RangeError);
  controller.setSpeed(1.5);
  controller.pause();
  controller.setAuto(true);
  expect(controller.status.speed).toBe(1);
  controller.setSpeed(64);
  controller.changeSpeed(1);
  expect(controller.status.speed).toBe(96);
  controller.changeSpeed(1);
  controller.changeSpeed(1);
  expect(controller.status.speed).toBe(128);
  expect(() => controller.setSpeed(129)).toThrow(RangeError);
  expect(advance(5000)).toBe(false);
  controller.turn("Up");
  expect(controller.status).toMatchObject({
    auto: false,
    paused: true,
    speed: 1.5,
  });
  controller.resume();
  expect(advance(146)).toBe(false);
  expect(advance(1)).toBe(true);
  controller.setAuto(true);
  controller.reset();
  expect(controller.status).toMatchObject({
    auto: true,
    paused: false,
    speed: 128,
    score: 0,
  });
  expect([game.width, game.height]).toEqual([13, 9]);
});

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

test("128× takes multiple steps per frame and stops immediately on victory", () => {
  using game = new Snake(8, 6, 0);
  game.auto = true;
  const notify = vi.fn();
  const { controller, advance } = createPlayer(game, Direction, 128, notify);
  expect(advance((220 * 48) / 128)).toBe(true);
  expect(controller.status.score).toBeGreaterThan(0);
  expect(notify).toHaveBeenCalledTimes(1);
  expect(advance(10000)).toBe(true);
  expect(controller.status).toMatchObject({ won: true, over: true, score: 45 });
  expect(advance(100)).toBe(false);
  controller.reset();
  expect(advance(1)).toBe(false);
  expect(advance(3)).toBe(true);
});
