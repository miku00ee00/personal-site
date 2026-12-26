import { expect, test } from "bun:test";

import type { Weather } from "../../_helpers/weather.schema";
import { ambientSettings, ambientTheme, defaults } from "./ambient.helper";

const clear: Weather = {
  condition: "Clear",
  day: true,
  observedAt: 0,
};

test("automatic atmosphere follows local daylight and weather", () => {
  expect(ambientTheme("auto", clear)).toBe("sunlight");
  expect(ambientTheme("auto", { ...clear, day: false })).toBe("starlight");
  expect(ambientTheme("auto", undefined)).toBeNull();
  expect(ambientTheme("auto", null)).toBeNull();
  for (const [condition, scene] of [
    ["Rain", "rain"],
    ["Drizzle", "rain"],
    ["Storm", "rain"],
    ["Snow", "snow"],
    ["Fog", "mist"],
    ["Cloudy", "clouds"],
  ] as const) {
    expect(ambientTheme("auto", { ...clear, condition })).toBe(scene);
  }
});

test("manual scenes work independently of the weather reading", () => {
  expect(ambientTheme("rain", clear)).toBe("rain");
  expect(ambientTheme("snow", null)).toBe("snow");
  expect(ambientTheme("auto", clear)).toBe("sunlight");
});

test("saved settings accept still scenes and reject invalid values", () => {
  expect(ambientSettings.safeParse({ ...defaults, speed: 0 }).success).toBe(
    true,
  );
  for (const invalid of [
    { speed: -1 },
    { speed: 3 },
    { intensity: 101 },
    { scene: "unknown" },
  ]) {
    expect(ambientSettings.safeParse({ ...defaults, ...invalid }).success).toBe(
      false,
    );
  }
});
