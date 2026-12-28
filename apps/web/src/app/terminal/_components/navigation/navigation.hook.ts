import { useStore, useSetAtom } from "jotai";
import { useRouter, useSearchParams } from "next/navigation";
import { useLayoutEffect, useMemo } from "react";

import { getWindow } from "#modules/browser";
import {
  parseTerminalPath,
  rootLocation,
  terminalHash,
  type TerminalLocation,
  terminalPath,
} from "#modules/routes/terminal/location.helper";
import { selectedRowAtom, scrollTopAtom } from "#terminal/atoms/tree.atom";
import { sendToDesk } from "#terminal/browser/desk.browser";

import {
  deskAtom,
  originAtom,
  passkeyLoginAtom,
  rememberLocationAtom,
  returnLocation,
} from "./navigation.atom";

export const useProgramLocation = (program: "tree" | "bash") => {
  const params = useSearchParams();
  const current = useMemo(
    () => parseTerminalPath(program, params),
    [program, params],
  );
  const remember = useSetAtom(rememberLocationAtom);
  useLayoutEffect(() => {
    remember(current);
  }, [current, remember]);
  return current;
};

export const useReplaceLocation = () => {
  const router = useRouter();
  const store = useStore();
  return (target: TerminalLocation, embedded = false) => {
    const { location, history } = getWindow();
    const url = terminalPath(target, embedded);
    if (url === location.pathname + location.search + location.hash) return;
    // Expanding a folder or changing cwd only changes client-side state.
    if (url.split("?")[0] === location.pathname)
      return history.replaceState(null, "", url);

    // Prefetch the reader or its launcher, skipping the initial boot.
    const { program } = target;
    if (program === "less" || program === store.get(originAtom).program)
      router.prefetch(url, { kind: "full" });
    router.replace(url, { scroll: false });
  };
};

export const useTerminalNavigation = () => {
  const store = useStore();
  const replace = useReplaceLocation();
  const navigate = (
    destination: Partial<TerminalLocation>,
    mode: "soft" | "reload" = "soft",
  ) => {
    const next = { ...rootLocation, ...destination };
    const embedded = Boolean(store.get(deskAtom));
    if (embedded)
      sendToDesk({ type: "terminal:navigate", hash: terminalHash(next) });
    if (mode === "reload")
      getWindow().location.replace(terminalPath(next, embedded));
    else if (!embedded) replace(next);
  };
  const tree = (expanded = store.get(originAtom).expanded ?? []) =>
    navigate({ program: "tree", expanded });
  const bash = (cwd = store.get(originAtom).cwd ?? "") =>
    navigate({ program: "bash", cwd });
  return {
    tree,
    bash,
    less: (file: string) => navigate({ program: "less", file }),
    vim: (file = "") => navigate({ program: "vim", file }),
    auth: (passkey = false) => {
      store.set(passkeyLoginAtom, passkey);
      navigate({ program: "auth" });
    },
    close: (file = "") => navigate(returnLocation(store.get(originAtom), file)),
    restartSession: () =>
      navigate(returnLocation(store.get(originAtom)), "reload"),
    reboot: () => {
      store.set(rememberLocationAtom, rootLocation);
      store.set(scrollTopAtom, 0);
      store.set(selectedRowAtom, "");
      navigate(rootLocation);
    },
  };
};
