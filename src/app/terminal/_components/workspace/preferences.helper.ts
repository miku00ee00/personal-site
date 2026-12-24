import { z } from "zod";

const toggle = z.enum(["true", "false"]);
const preferences = z.object({
  CLOCK_FORMAT: z.enum(["12h", "24h"]),
  LAMP: z.enum(["on", "off"]),
  BOOT_ANIMATION: toggle,
  SHOW_HIDDEN: toggle,
  CURSOR_BLINK: toggle,
});

const keys = preferences.keyof();
type Preferences = z.infer<typeof preferences>;

export const preferenceText = (values: Preferences) =>
  [
    "# NestOS preferences",
    "",
    ...Object.entries(values).map(([key, value]) => `${key}=${value}`),
  ].join("\n");

export const parsePreferences = (text: string) => {
  const fields: Record<string, string> = {};
  const lines = new Map<string, number>();
  for (const [index, raw] of text.split("\n").entries()) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const split = line.indexOf("=");
    const label = `Line ${index + 1}`;
    if (split < 0) return { error: `${label}: expected KEY=value` };
    const key = line.slice(0, split).trim();
    const value = line.slice(split + 1).trim();
    if (!keys.safeParse(key).success)
      return { error: `${label}: unknown setting "${key}"` };
    if (lines.has(key)) return { error: `${label}: duplicate ${key}` };
    lines.set(key, index + 1);
    fields[key] = value;
  }
  const result = preferences.safeParse(fields);
  if (result.success) return { values: result.data };
  const issue = result.error.issues[0];
  const key = String(issue.path[0]);
  const line = lines.get(key);
  if (!line) return { error: `Missing setting: ${key}` };
  const expected =
    issue.code === "invalid_value" ? issue.values.join(" or ") : issue.message;
  return { error: `Line ${line}: ${key} expects ${expected}` };
};
