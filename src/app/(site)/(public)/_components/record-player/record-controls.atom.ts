import * as z from "zod";

import { createStoredPreferenceAtom } from "#atoms/storage/stored-preference.atom";

export const recordControlsPinnedAtom = createStoredPreferenceAtom(
  "redesign:record-controls-pinned:v1",
  false,
  z.boolean(),
);
