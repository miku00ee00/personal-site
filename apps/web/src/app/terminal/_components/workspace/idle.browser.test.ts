import { afterEach, beforeEach, expect, jest, mock, test } from "bun:test";

import { type IdleSession, watchIdle } from "./idle.browser";

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

const setup = () => {
  const target = new EventTarget();
  const change = mock((_session?: IdleSession) => {});
  const stop = watchIdle(target, change);
  const send = (type: string) =>
    target.dispatchEvent(new Event(type, { cancelable: true }));
  return { target, change, stop, send };
};

test("activity delays sleep and the first key only wakes the terminal", () => {
  const { target, change, stop, send } = setup();
  const shortcut = mock();
  target.addEventListener("keydown", shortcut);
  jest.advanceTimersByTime(59_999);
  expect(send("wheel")).toBe(true);
  jest.advanceTimersByTime(59_999);
  expect(change).not.toHaveBeenCalled();
  jest.advanceTimersByTime(1);
  expect(change.mock.calls[0][0]?.wake).toBeFunction();
  expect(send("keydown")).toBe(false);
  expect(shortcut).not.toHaveBeenCalled();
  expect(change).toHaveBeenLastCalledWith(undefined);
  expect(send("keydown")).toBe(true);
  expect(shortcut).toHaveBeenCalledTimes(1);
  stop();
  jest.advanceTimersByTime(60_000);
  expect(change).toHaveBeenCalledTimes(2);
});

test("a tap starting with pointer movement cannot click through the overlay", () => {
  const { change, stop, send } = setup();
  jest.advanceTimersByTime(60_000);
  expect(send("pointermove")).toBe(false);
  expect(send("pointerdown")).toBe(false);
  jest.advanceTimersByTime(200);
  expect(send("click")).toBe(false);
  expect(change).toHaveBeenCalledTimes(2);
  expect(send("click")).toBe(true);
  jest.advanceTimersByTime(60_000);
  expect(send("pointermove")).toBe(false);
  jest.advanceTimersByTime(150);
  expect(change).toHaveBeenLastCalledWith(undefined);
  stop();
});

test("a failed screensaver releases input and rearms the timer", () => {
  const { change, stop, send } = setup();
  jest.advanceTimersByTime(60_000);
  change.mock.calls[0][0]?.wake();
  expect(send("beforeinput")).toBe(true);
  jest.advanceTimersByTime(60_000);
  expect(change).toHaveBeenCalledTimes(3);
  stop();
  expect(send("keydown")).toBe(true);
});
