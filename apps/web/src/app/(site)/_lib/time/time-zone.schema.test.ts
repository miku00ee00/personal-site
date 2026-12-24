import { expect, test } from "bun:test";

import { timeZoneSchema } from "./time-zone.schema";

test("the display time zone must be set and supported", () => {
  for (const value of [undefined, "", "  ", "Invalid/Timezone"])
    expect(timeZoneSchema.safeParse(value).success).toBe(false);
  expect(timeZoneSchema.parse(" Asia/Shanghai ")).toBe("Asia/Shanghai");
});
