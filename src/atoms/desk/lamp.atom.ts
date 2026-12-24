import * as z from "zod";

import { createStoredPreferenceAtom } from "#atoms/storage/stored-preference.atom";

export const lampOnAtom = createStoredPreferenceAtom(
  "redesign:lamp-on:v1",
  true,
  z.boolean(),
);
