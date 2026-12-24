import * as z from "zod";

import { createStoredPreferenceAtom } from "#atoms/storage/stored-preference.atom";

export const recordControlsPinnedAtom = createStoredPreferenceAtom(
  "record-controls-pinned",
  false,
  z.boolean(),
);
