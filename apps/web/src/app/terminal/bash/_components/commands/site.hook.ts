import { useSwitchLamp } from "#terminal/components/workspace/preferences.hook";
import { useMusic } from "#terminal/hooks/music.hook";

import { defineCommand } from "./command.helper";
import { choice } from "./input.helper";

export const useLampCommand = () => {
  const switchLamp = useSwitchLamp();
  return defineCommand({
    name: "lamp",
    description: "Switch the desk lamp",
    input: choice("on", "off"),
    run: (value, { line }) => {
      switchLamp(value === "on");
      return line;
    },
  });
};

export const useMusicCommand = () => {
  const { music } = useMusic();
  return defineCommand({
    name: "music",
    description: "Control playback",
    input: choice("play", "pause"),
    run: (value) => music(value === "play"),
  });
};
