import { atom } from "jotai";
import { z } from "zod";

import { createStoredPreferenceAtom } from "#atoms/storage/stored-preference.atom";

import { ambientSettings, defaults } from "./ambient.helper";

export const ambientSettingsAtom = createStoredPreferenceAtom(
  "atmosphere-settings",
  defaults,
  ambientSettings,
);

export const ambientEnabledAtom = createStoredPreferenceAtom(
  "desk-atmosphere",
  true,
  z.boolean(),
);

export const automaticWeatherAtom = atom(
  (get) => get(ambientEnabledAtom) && get(ambientSettingsAtom).scene === "auto",
);
