import { z } from "zod";

import { createStoredPreferenceAtom } from "#atoms/storage/stored-preference.atom";

export const showHiddenAtom = createStoredPreferenceAtom(
  "nest:show-hidden",
  false,
  z.boolean(),
);
