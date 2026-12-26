import { useAtomValue, useSetAtom, useStore } from "jotai";

import { lampOnAtom } from "#atoms/desk/lamp.atom";
import { paths } from "#modules/routes/terminal/location.helper";
import { sendToDesk } from "#terminal/browser/desk.browser";
import { clockFormatAtom } from "#terminal/components/header/clock.atom";
import { deskAtom } from "#terminal/components/navigation/navigation.atom";
import type { TextFile } from "#terminal/helpers/files.helper";

import { preferenceText, parsePreferences } from "./preferences.helper";

export const useSwitchLamp = () => {
  const store = useStore();
  return (on: boolean) => {
    store.set(lampOnAtom, on);
    if (store.get(deskAtom)) sendToDesk({ type: "terminal:lamp", on });
  };
};

export const usePreferenceText = () => {
  const clock = useAtomValue(clockFormatAtom);
  const lamp = useAtomValue(lampOnAtom);
  return preferenceText({ CLOCK_FORMAT: clock, LAMP: lamp ? "on" : "off" });
};

export const usePreferences = (): TextFile => {
  const setClock = useSetAtom(clockFormatAtom);
  const switchLamp = useSwitchLamp();
  const body = usePreferenceText();
  return {
    kind: "text",
    name: paths.preferences,
    key: paths.preferences,
    body,
    write: (text) => {
      const { values, error } = parsePreferences(text);
      if (!values) return error;
      setClock(values.CLOCK_FORMAT);
      switchLamp(values.LAMP === "on");
    },
  };
};
