import * as stylex from "@stylexjs/stylex";
import { useAtomValue } from "jotai";
import { useEffect, useRef, useState } from "react";

import { getWindow } from "#modules/browser";
import { reportBirdWin } from "#terminal/browser/desk.browser";
import { birdPalette } from "#terminal/components/bird/palette.const";
import { deskAtom } from "#terminal/components/navigation/navigation.atom";
import { ansi } from "#terminal/design/tokens/terminal.stylex";

import { type IdleSession, watchIdle } from "./idle.browser";

const styles = stylex.create({
  screen: {
    position: "fixed",
    inset: 0,
    zIndex: 1,
    backgroundColor: ansi.background,
    cursor: "none",
    touchAction: "none",
    "::after": {
      content: '""',
      position: "absolute",
      inset: 0,
      backgroundImage:
        "repeating-linear-gradient(0deg, transparent 0 2px, #0002 2px 3px)",
      boxShadow: "inset 0 0 24px #02070566",
    },
  },
  canvas: { display: "block", width: "100%", height: "100%" },
});

const IdleScreen = () => {
  const [session, setSession] = useState<IdleSession>();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => watchIdle(getWindow(), setSession), []);
  useEffect(() => {
    const screen = canvas.current;
    if (!session || !screen) return;
    const abort = new AbortController();
    const { signal } = abort;
    let restart: ReturnType<typeof setTimeout> | undefined;
    const start = async () => {
      const { createBirdGame } =
        await import("#components/bird/bird-game.browser");
      if (signal.aborted) return;
      const cell = Math.max(
        15,
        screen.clientWidth / 32,
        screen.clientHeight / 20,
      );
      const game = await createBirdGame(screen, {
        signal,
        palette: birdPalette,
        auto: true,
        width: Math.max(8, Math.round(screen.clientWidth / cell)),
        height: Math.max(6, Math.round(screen.clientHeight / cell)),
        onWin: reportBirdWin,
        onChange: ({ over, won }) => {
          if (over) restart = setTimeout(won ? session.wake : game.reset, 1200);
        },
      });
    };
    void start().catch(() => {
      if (!signal.aborted) session.wake();
    });
    return () => {
      abort.abort();
      clearTimeout(restart);
    };
  }, [session]);

  return session ? (
    <div {...stylex.props(styles.screen)}>
      <canvas
        ref={canvas}
        aria-label="Hungry Bird screensaver"
        {...stylex.props(styles.canvas)}
      />
    </div>
  ) : null;
};

export const Screensaver = () => {
  const desk = useAtomValue(deskAtom);
  return desk && !desk.enlarged ? <IdleScreen /> : null;
};
