import * as z from "zod";

import { createStoredPreferenceAtom } from "#atoms/storage/stored-preference.atom";
export const clockFormatAtom = createStoredPreferenceAtom(
  "clock-format",
  "24h",
  z.enum(["12h", "24h"]),
);
