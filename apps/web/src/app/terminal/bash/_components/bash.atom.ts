import { atom } from "jotai";

type Line = {
  id: number;
  command: string;
  admin: boolean;
  cwd: string;
  text: string;
};

export const historyAtom = atom<string[]>([]);
export const linesAtom = atom<Line[]>([]);
export const serialAtom = atom(0);
