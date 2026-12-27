import { useAtomValue } from "jotai";
import type { ComponentProps } from "react";

import { BirdGame } from "#components/bird/bird-game.component";
import { reportBirdWin } from "#terminal/browser/desk.browser";
import { deskAtom } from "#terminal/components/navigation/navigation.atom";

import { birdPalette } from "./palette.const";

const TerminalBirdGame = (
  props: Omit<ComponentProps<typeof BirdGame>, "palette" | "onWin">,
) => {
  const desk = useAtomValue(deskAtom);
  return (
    <BirdGame
      {...props}
      palette={birdPalette}
      onWin={desk ? reportBirdWin : undefined}
    />
  );
};

export default TerminalBirdGame;
