import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { type IdleSession, watchIdle } from "./idle.browser";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const setup = () => {
  const target = new EventTarget();
  const change = vi.fn((_session?: IdleSession) => {});
  const stop = watchIdle(target, change);
  const send = (type: string) =>
    target.dispatchEvent(new Event(type, { cancelable: true }));
  return { target, change, stop, send };
};

test("activity delays sleep and the first key only wakes the terminal", () => {
  const { target, change, stop, send } = setup();
  const shortcut = vi.fn();
  target.addEventListener("keydown", shortcut);
  vi.advanceTimersByTime(59_999);
  expect(send("wheel")).toBe(true);
  vi.advanceTimersByTime(59_999);
  expect(change).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(change.mock.calls[0][0]?.wake).toBeTypeOf("function");
  expect(send("keydown")).toBe(false);
  expect(shortcut).not.toHaveBeenCalled();
  expect(change).toHaveBeenLastCalledWith(undefined);
  expect(send("keydown")).toBe(true);
  expect(shortcut).toHaveBeenCalledTimes(1);
  stop();
  vi.advanceTimersByTime(60_000);
  expect(change).toHaveBeenCalledTimes(2);
});

test("a tap starting with pointer movement cannot click through the overlay", () => {
  const { change, stop, send } = setup();
  vi.advanceTimersByTime(60_000);
  expect(send("pointermove")).toBe(false);
  expect(send("pointerdown")).toBe(false);
  vi.advanceTimersByTime(200);
  expect(send("click")).toBe(false);
  expect(change).toHaveBeenCalledTimes(2);
  expect(send("click")).toBe(true);
  vi.advanceTimersByTime(60_000);
  expect(send("pointermove")).toBe(false);
  vi.advanceTimersByTime(150);
  expect(change).toHaveBeenLastCalledWith(undefined);
  stop();
});

test("a failed screensaver releases input and rearms the timer", () => {
  const { change, stop, send } = setup();
  vi.advanceTimersByTime(60_000);
  change.mock.calls[0][0]?.wake();
  expect(send("beforeinput")).toBe(true);
  vi.advanceTimersByTime(60_000);
  expect(change).toHaveBeenCalledTimes(3);
  stop();
  expect(send("keydown")).toBe(true);
});
