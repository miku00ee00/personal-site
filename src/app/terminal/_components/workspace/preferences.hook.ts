import { useAtom } from "jotai";

import { lampOnAtom } from "#atoms/desk/lamp.atom";
import { paths } from "#lib/shared/terminal/location.helper";
import { clockFormatAtom } from "#terminal/components/shell/clock.atom";
import { sendToDesk } from "#terminal/lib/desk.browser";
import type { TextFile } from "#terminal/lib/files.helper";

import {
  bootAnimationAtom,
  cursorBlinkAtom,
  showHiddenAtom,
} from "./preferences.atom";
import { preferenceText, parsePreferences } from "./preferences.helper";

export const usePreferences = (embedded: boolean) => {
  const [clock, setClock] = useAtom(clockFormatAtom);
  const [lamp, setLamp] = useAtom(lampOnAtom);
  const [bootAnimation, setBootAnimation] = useAtom(bootAnimationAtom);
  const [showHidden, setShowHidden] = useAtom(showHiddenAtom);
  const [blink, setBlink] = useAtom(cursorBlinkAtom);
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
      BOOT_ANIMATION: bootAnimation ? "true" : "false",
      SHOW_HIDDEN: showHidden ? "true" : "false",
      CURSOR_BLINK: blink ? "true" : "false",
    }),
    write: (text) => {
      const { values, error } = parsePreferences(text);
      if (!values) return error;
      setClock(values.CLOCK_FORMAT);
      switchLamp(values.LAMP === "on");
      setBootAnimation(values.BOOT_ANIMATION === "true");
      setShowHidden(values.SHOW_HIDDEN === "true");
      setBlink(values.CURSOR_BLINK === "true");
    },
  };
  return { file, bootAnimation, showHidden, blink, switchLamp };
};
