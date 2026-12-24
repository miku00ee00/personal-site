import { expect, test } from "bun:test";

import { resolveAppTimeZone } from "./time-zone.helper";

test("invalid display timezones use the explicit application fallback", () => {
  for (const value of [undefined, "", "  ", "Invalid/Timezone"])
    expect(resolveAppTimeZone(value)).toBe("America/New_York");
  expect(resolveAppTimeZone("Asia/Shanghai")).toBe("Asia/Shanghai");
});
