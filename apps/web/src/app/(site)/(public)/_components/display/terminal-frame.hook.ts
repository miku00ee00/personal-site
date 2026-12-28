import { useSetAtom } from "jotai";
import {
  useEffectEvent,
  useLayoutEffect,
  useState,
  type RefObject,
} from "react";

import { lampOnAtom } from "#atoms/desk/lamp.atom";
import { usePlayback } from "#hooks/audio/playback.hook";
import { getWindow, onWindowEvent } from "#modules/browser";
import {
  type DeskState,
  terminalMessage,
} from "#modules/routes/terminal/frame-messages.schema";
import { parseTerminalHash } from "#modules/routes/terminal/location.helper";

import { navigateTerminal } from "./terminal-location.browser";

export const useTerminalFrame = (
  frame: RefObject<HTMLIFrameElement | null>,
  deskHash: string | undefined,
  enlarged: boolean,
  ready: boolean,
  {
    toggle,
    onReady,
    shutdown,
    onBirdWin,
  }: {
    toggle: () => void;
    onReady: () => void;
    shutdown: () => void;
    onBirdWin: () => void;
  },
) => {
  // Panel sessions keep program changes local, including the initial boot into Tree.
  const [panelHash, setPanelHash] = useState("");
  const hash = deskHash ?? panelHash;
  const setLamp = useSetAtom(lampOnAtom);
  const player = usePlayback();
  const title = player?.track.title;
  const active = player?.active ?? false;
  const error = player?.state === "error";

  const sync = useEffectEvent(() => {
    // The first state starts the boot log. Wait until the bird has woken up.
    if (!ready) return;
    const state: DeskState = {
      type: "desk:state",
      hash,
      enlarged,
      player: title === undefined ? null : { title, active, error },
    };
    frame.current?.contentWindow?.postMessage(
      state,
      getWindow().location.origin,
    );
  });
  const receive = useEffectEvent((event: MessageEvent<unknown>) => {
    if (
      event.origin !== getWindow().location.origin ||
      !frame.current ||
      event.source !== frame.current.contentWindow
    )
      return;
    const message = terminalMessage.safeParse(event.data);
    if (!message.success) return;
    const action = message.data;
    switch (action.type) {
      case "terminal:ready":
        sync();
        onReady();
        break;
      case "terminal:toggle":
        toggle();
        break;
      case "terminal:shutdown":
        shutdown();
        break;
      case "terminal:bird-won":
        if (ready) onBirdWin();
        break;
      case "terminal:navigate": {
        if (deskHash === undefined) {
          setPanelHash(action.hash);
          break;
        }
        const { program, file, expanded, cwd } = parseTerminalHash(action.hash);
        navigateTerminal({ program, file, expanded, cwd }, true);
        break;
      }
      case "terminal:lamp":
        setLamp(action.on);
        break;
      case "terminal:music":
        if (player && player.active !== action.playing) player.toggle();
        break;
    }
  });
  useLayoutEffect(() => {
    const listener = (event: MessageEvent<unknown>) => receive(event);
    return onWindowEvent("message", listener);
  }, []);
  useLayoutEffect(() => {
    sync();
  }, [ready, hash, enlarged, title, active, error]);
};
