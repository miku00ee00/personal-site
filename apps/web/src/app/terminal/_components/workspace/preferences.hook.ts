import { useAtom } from "jotai";

import { lampOnAtom } from "#atoms/desk/lamp.atom";
import { paths } from "#lib/shared/terminal/location.helper";
import { clockFormatAtom } from "#terminal/components/shell/clock.atom";
import { sendToDesk } from "#terminal/lib/desk.browser";
import type { TextFile } from "#terminal/lib/files.helper";

import { showHiddenAtom } from "./preferences.atom";
import { preferenceText, parsePreferences } from "./preferences.helper";

export const usePreferences = (embedded: boolean) => {
  const [clock, setClock] = useAtom(clockFormatAtom);
  const [lamp, setLamp] = useAtom(lampOnAtom);
  const [showHidden, setShowHidden] = useAtom(showHiddenAtom);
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
      SHOW_HIDDEN: showHidden ? "true" : "false",
    }),
    write: (text) => {
      const { values, error } = parsePreferences(text);
      if (!values) return error;
      setClock(values.CLOCK_FORMAT);
      switchLamp(values.LAMP === "on");
      setShowHidden(values.SHOW_HIDDEN === "true");
    },
  };
  return { file, showHidden, switchLamp };
};
