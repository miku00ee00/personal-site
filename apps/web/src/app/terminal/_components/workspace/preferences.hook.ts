import { useAtom } from "jotai";

import { lampOnAtom } from "#atoms/desk/lamp.atom";
import { paths } from "#modules/routes/terminal/location.helper";
import { sendToDesk } from "#terminal/browser/desk.browser";
import { clockFormatAtom } from "#terminal/components/header/clock.atom";
import type { TextFile } from "#terminal/helpers/files.helper";

import { preferenceText, parsePreferences } from "./preferences.helper";

export const usePreferences = (embedded: boolean) => {
  const [clock, setClock] = useAtom(clockFormatAtom);
  const [lamp, setLamp] = useAtom(lampOnAtom);
  const switchLamp = (on: boolean) => {
    setLamp(on);
    if (embedded) sendToDesk({ type: "terminal:lamp", on });
  };
  const file: TextFile = {
    kind: "text",
    name: paths.preferences,
    key: paths.preferences,
    body: preferenceText({
      CLOCK_FORMAT: clock,
      LAMP: lamp ? "on" : "off",
    }),
    write: (text) => {
      const { values, error } = parsePreferences(text);
      if (!values) return error;
      setClock(values.CLOCK_FORMAT);
      switchLamp(values.LAMP === "on");
    },
  };
  return { file, switchLamp };
};
