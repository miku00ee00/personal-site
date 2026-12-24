import { z } from "zod";

import { createStoredPreferenceAtom } from "#atoms/storage/stored-preference.atom";

export const bootAnimationAtom = createStoredPreferenceAtom(
  "nest:boot-animation",
  true,
  z.boolean(),
);
export const showHiddenAtom = createStoredPreferenceAtom(
  "nest:show-hidden",
  false,
  z.boolean(),
);
export const cursorBlinkAtom = createStoredPreferenceAtom(
  "nest:cursor-blink",
  true,
  z.boolean(),
);
