import { atom } from "jotai";

import type { DeskState } from "#modules/routes/terminal/frame-messages.schema";
import {
  rootLocation,
  type TerminalLocation,
} from "#modules/routes/terminal/location.helper";

export const deskAtom = atom<DeskState | null | undefined>(undefined);

type Origin = {
  program?: "tree" | "bash";
  expanded?: readonly string[];
  cwd?: string;
};

export const originAtom = atom<Origin>({});
export const rememberLocationAtom = atom(
  null,
  (get, set, current: TerminalLocation) => {
    const { program, expanded, cwd } = current;
    if (program === "tree")
      set(originAtom, { ...get(originAtom), program, expanded });
    if (program === "bash")
      set(originAtom, { ...get(originAtom), program, cwd });
    if (!program) set(originAtom, {});
  },
);

// A shared file URL has no launcher. Open its containing folder on exit.
export const returnLocation = (origin: Origin, file = ""): TerminalLocation => {
  if (origin.program === "bash")
    return { ...rootLocation, program: "bash", cwd: origin.cwd ?? "" };
  const folder = file.includes("/") ? [file.split("/")[0]] : [];
  return {
    ...rootLocation,
    program: "tree",
    expanded: origin.expanded ?? folder,
  };
};

export const passkeyLoginAtom = atom(false);
