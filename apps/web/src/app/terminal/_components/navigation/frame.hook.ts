import { useSetAtom } from "jotai";
import { useLayoutEffect, useEffectEvent } from "react";

import { getWindow, onWindowEvent } from "#modules/browser";
import { deskMessage } from "#modules/routes/terminal/frame-messages.schema";
import { parseTerminalHash } from "#modules/routes/terminal/location.helper";
import { sendToDesk } from "#terminal/browser/desk.browser";

import { deskAtom } from "./navigation.atom";
import { useReplaceLocation } from "./navigation.hook";

export const useTerminalFrame = (embedded: boolean) => {
  const setDesk = useSetAtom(deskAtom);
  const replace = useReplaceLocation();
  const receive = useEffectEvent((event: MessageEvent<unknown>) => {
    const { location, parent } = getWindow();
    if (event.origin !== location.origin || event.source !== parent) return;
    const message = deskMessage.safeParse(event.data);
    if (!message.success) return;
    setDesk(message.data);
    replace(parseTerminalHash(message.data.hash), true);
  });
  useLayoutEffect(() => {
    if (!embedded) return;
    const listener = (event: MessageEvent<unknown>) => receive(event);
    const unsubscribe = onWindowEvent("message", listener);
    sendToDesk({ type: "terminal:ready" });
    return unsubscribe;
  }, [embedded]);
};
