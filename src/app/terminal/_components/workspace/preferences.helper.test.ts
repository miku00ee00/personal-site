import { expect, test } from "bun:test";

import { parsePreferences, preferenceText } from "./preferences.helper";

const settings = {
  CLOCK_FORMAT: "24h",
  LAMP: "on",
  BOOT_ANIMATION: "true",
  SHOW_HIDDEN: "false",
  CURSOR_BLINK: "true",
} as const;
const file = preferenceText(settings);
test("preferences support comments and round trip", () => {
  expect(parsePreferences(file)).toEqual({ values: settings });
  expect(parsePreferences(file.replace("LAMP=on", "LAMP = off"))).toEqual({
    values: { ...settings, LAMP: "off" },
  });
});
test("invalid settings report the field and its line", () => {
  expect(parsePreferences(file.replace("24h", "10h")).error).toBe(
    "Line 3: CLOCK_FORMAT expects 12h or 24h",
  );
  expect(parsePreferences(file.replace("LAMP=on", "")).error).toBe(
    "Missing setting: LAMP",
  );
  expect(parsePreferences("LAMP=on\nLAMP=off").error).toContain(
    "duplicate LAMP",
  );
  expect(parsePreferences("USER=admin").error).toContain(
    'unknown setting "USER"',
  );
  expect(parsePreferences("run anything").error).toContain(
    "expected KEY=value",
  );
});
