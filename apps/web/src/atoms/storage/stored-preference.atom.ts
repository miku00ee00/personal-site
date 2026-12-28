import { atomWithReset, atomWithStorage, createJSONStorage } from "jotai/utils";
import type { z } from "zod";

import { isBrowser, storage } from "#modules/browser";

export const createStoredPreferenceAtom = <Value>(
  key: string,
  initialValue: Value,
  schema: z.ZodType<Value>,
) => {
  if (!isBrowser()) return atomWithReset(initialValue);
  const preferences = createJSONStorage<Value>(() => storage, {
    reviver: (property, value: unknown) => {
      if (property !== "") return value;
      const parsed = schema.safeParse(value);
      return parsed.success ? parsed.data : initialValue;
    },
  });
  return atomWithStorage(key, initialValue, preferences);
};
