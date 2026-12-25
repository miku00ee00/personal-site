import { useSetAtom } from "jotai";
import { useLayoutEffect, useEffectEvent } from "react";

import { ROUTES } from "#lib/shared/routes/routes.const";
import { deskMessage } from "#lib/shared/terminal/frame-messages.schema";
import {
  parseTerminalHash,
  parseTerminalPath,
} from "#lib/shared/terminal/location.helper";
import { sendToDesk } from "#terminal/browser/desk.browser";

import { deskAtom } from "./navigation.atom";
import { useReplaceLocation } from "./navigation.hook";

export const useTerminalFrame = (embedded: boolean) => {
  const setDesk = useSetAtom(deskAtom);
  const replace = useReplaceLocation();
  const receive = useEffectEvent((event: MessageEvent<unknown>) => {
    if (event.origin !== location.origin || event.source !== window.parent)
      return;
    const message = deskMessage.safeParse(event.data);
    if (!message.success) return;
    setDesk(message.data);
    replace(parseTerminalHash(message.data.hash), true);
  });
  const bookmark = useEffectEvent(() => {
    const target = parseTerminalHash(location.hash);
    if (target.program) replace(target);
    else if (location.pathname === ROUTES.TERMINAL) {
      const root = parseTerminalPath("", new URLSearchParams(location.search));
      if (root.program) replace(root);
    }
  });
  useLayoutEffect(() => {
    if (!embedded) {
      const follow = () => bookmark();
      follow();
      window.addEventListener("hashchange", follow);
      return () => window.removeEventListener("hashchange", follow);
    }
    const listener = (event: MessageEvent<unknown>) => receive(event);
    window.addEventListener("message", listener);
    sendToDesk({ type: "terminal:ready" });
    return () => window.removeEventListener("message", listener);
  }, [embedded]);
};
