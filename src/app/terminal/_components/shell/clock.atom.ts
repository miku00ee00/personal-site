import * as z from "zod";

import { createStoredPreferenceAtom } from "#atoms/storage/stored-preference.atom";
export const clockFormatAtom = createStoredPreferenceAtom(
  "redesign:clock-format:v1",
  "24h",
  z.enum(["12h", "24h"]),
);
