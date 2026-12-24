import { useLayoutEffect, useRef, useState } from "react";

import { useTerminalLocation } from "#hooks/terminal/location.hook";
import { navigateTerminal } from "#lib/client/terminal/navigation.browser";
import {
  deskMessage,
  type DeskState,
} from "#lib/shared/terminal/frame-messages.schema";
import {
  parseTerminalHash,
  rootLocation,
  terminalHash,
  type TerminalLocation,
} from "#lib/shared/terminal/location.helper";
import { sendToDesk } from "#terminal/lib/desk.browser";

export const useTerminalSession = (embedded: boolean, initialHash: string) => {
  const local = useTerminalLocation(initialHash);
  const [desk, setDesk] = useState<DeskState>();
  useLayoutEffect(() => {
    if (!embedded) return;
    const receive = (event: MessageEvent<unknown>) => {
      if (event.origin !== location.origin || event.source !== window.parent)
        return;
      const message = deskMessage.safeParse(event.data);
      if (message.success) setDesk(message.data);
    };
    window.addEventListener("message", receive);
    sendToDesk({ type: "terminal:ready" });
    return () => window.removeEventListener("message", receive);
  }, [embedded]);

  // Program changes update one terminal session in place.
  const current = desk ? parseTerminalHash(desk.hash) : (local ?? rootLocation);
  const navigate = (changes: Partial<TerminalLocation>) => {
    if (!embedded) return navigateTerminal(changes, true);
    sendToDesk({
      type: "terminal:navigate",
      hash: terminalHash({ ...current, ...changes }),
    });
  };
  // Keep the launch context out of shareable program URLs.
  const tree = useRef<readonly string[] | undefined>(undefined);
  const directory = useRef("");
  const fromShell = useRef(false);
  useLayoutEffect(() => {
    if (current.program === "tree") {
      tree.current = current.expanded;
      fromShell.current = false;
    } else if (current.program === "shell") {
      directory.current = current.cwd;
      fromShell.current = true;
    } else if (!current.program) {
      tree.current = undefined;
      directory.current = "";
      fromShell.current = false;
    }
  }, [current.program, current.expanded, current.cwd]);
  const showTree = () => {
    const parent = current.file.split("/")[0];
    navigate({ program: "tree", expanded: tree.current ?? [parent] });
  };
  const shell = () => navigate({ program: "shell", cwd: directory.current });
  return {
    ...current,
    shell,
    showTree,
    close: () => (fromShell.current ? shell() : showTree()),
    ready: Boolean(embedded ? desk : local),
    navigate,
    enlarged: desk?.enlarged ?? false,
    onToggle: embedded
      ? () => sendToDesk({ type: "terminal:toggle" })
      : undefined,
    player: embedded ? (desk?.player ?? null) : undefined,
  };
};
