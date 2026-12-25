import { expect, test } from "bun:test";

import { counterStart, counterSteps } from "./counter.helper";

test("only the displayed starting point is offset", () => {
  expect(counterStart(0)).toBe(0);
  expect(counterStart(11)).toBe(0);
  expect(counterStart(1250)).toBe(1200);
});

test("each new like gets a tick, with longer pauses near the end", () => {
  const steps = counterSteps(11, 19);
  expect(steps.map(({ value }) => value)).toEqual([
    12, 13, 14, 15, 16, 17, 18, 19,
  ]);
  const gaps = steps.map(({ at }, i) => at - (steps[i - 1]?.at ?? 0));
  expect(gaps).toEqual(gaps.toSorted((a, b) => a - b));
  expect(gaps[0]).toBeLessThan(gaps[7]);
  expect(steps.at(-1)?.at).toBeLessThanOrEqual(400);
});

test("large differences stay bounded and corrections land on the exact value", () => {
  const steps = counterSteps(1250, 30000);
  expect(steps).toHaveLength(12);
  expect(steps.at(-1)).toEqual({ value: 30000, at: 600 });
  expect(counterSteps(2, 0).map(({ value }) => value)).toEqual([1, 0]);
  expect(counterSteps(19, 19)).toEqual([]);
});
