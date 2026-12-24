import * as z from "zod";

import { createStoredPreferenceAtom } from "#atoms/storage/stored-preference.atom";

export const lampOnAtom = createStoredPreferenceAtom("lamp", true, z.boolean());
