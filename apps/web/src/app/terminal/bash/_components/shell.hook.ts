import { clamp } from "es-toolkit";
import { useAtom, useStore } from "jotai";
import { useRef, useState } from "react";

import { logout } from "#/actions/auth.actions";
import {
  type LocalPath,
  resolveFile,
  type VirtualPath,
} from "#modules/routes/terminal/location.helper";
import { cat } from "#terminal/actions/file.actions";

import { historyAtom, linesAtom, serialAtom } from "./bash.atom";
import {
  complete,
  type FileSystem,
  interpret,
  safeCommand,
} from "./commands.helper";

export type ShellContext = Readonly<{
  fs: FileSystem;
  text: Record<LocalPath | VirtualPath, string>;
  authenticated: boolean;
  cwd: string;
  env: Map<string, string>;
}>;

export type ShellActions = Readonly<{
  cd: (path: string) => void;
  lamp: (on: boolean) => void;
  music: (playing: boolean) => string;
  open: (program: "less" | "vim", file: string) => void;
  login: (passkey: boolean) => void;
  publish: () => void;
  back: () => void;
  reboot: () => void;
  like: () => void;
}>;

export const useShell = (
  { fs, text: bodies, authenticated, cwd, env }: ShellContext,
  actions: ShellActions,
) => {
  const store = useStore();
  const [history, setHistory] = useAtom(historyAtom);
  const position = useRef(history.length);
  const draft = useRef("");
  const task = useRef<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [lines, setLines] = useAtom(linesAtom);

  const write = (command: string, text = "") => {
    const id = store.get(serialAtom) + 1;
    store.set(serialAtom, id);
    const line = { id, command, authenticated, cwd, text };
    setLines((prev) => [...prev.slice(-149), line]);
    return line.id;
  };
  const run = async (raw: string) => {
    if (task.current) return;
    const command = raw.trim();
    const safe = safeCommand(command);
    const next = command ? [...history.slice(-99), safe] : history;
    setHistory(next);
    position.current = next.length;
    draft.current = "";
    const id = write(safe);
    if (!command) return;
    const result = interpret(fs, cwd, command, authenticated, next, env);
    const output = (text: string) =>
      setLines((prev) =>
        prev.map((line) => (line.id === id ? { ...line, text } : line)),
      );
    const wait = async (action: () => Promise<string | void>) => {
      task.current = id;
      setBusy(true);
      try {
        const text = await action();
        if (task.current === id && text !== undefined) output(text);
      } catch {
        if (task.current === id) output("Request failed. Try again.");
      } finally {
        if (task.current === id) {
          task.current = null;
          setBusy(false);
        }
      }
    };
    switch (result.type) {
      case "print":
        return output(result.text);
      case "cd":
        return actions.cd(result.cwd);
      case "tree":
        return actions.back();
      case "clear":
        return setLines([]);
      case "cat": {
        const { file } = result;
        const resource = resolveFile(file.key);
        if (resource?.type === "local" || resource?.type === "virtual")
          return output(bodies[resource.path]);
        return wait(() => cat(file.key));
      }
      case "less":
      case "vim":
        return actions.open(result.type, result.file?.key ?? "");
      case "login":
        return actions.login(result.passkey);
      case "publish":
        return actions.publish();
      case "logout":
        return wait(async () => {
          await logout();
          window.location.reload();
        });
      case "like":
        return actions.like();
      case "reboot":
        setHistory([]);
        position.current = 0;
        setLines([]);
        return actions.reboot();
      case "lamp":
        actions.lamp(result.on);
        return output(command);
      case "music":
        return output(actions.music(result.on));
    }
  };

  const cancel = () => {
    task.current = null;
    setBusy(false);
    write("^C");
    position.current = history.length;
  };
  const recall = (line: string, step: number) => {
    const end = history.length;
    if (position.current === end) draft.current = line;
    position.current = clamp(position.current + step, 0, end);
    return history[position.current] ?? draft.current;
  };
  const suggest = (line: string, cursor: number, list: boolean) => {
    const result = complete(fs, cwd, line, cursor, env);
    if (list && result.matches.length !== 1)
      write(safeCommand(line), result.matches.join("  ") || "No matches");
    return result;
  };
  return {
    lines,
    busy,
    run,
    cancel,
    clear: () => setLines([]),
    recall,
    suggest,
  };
};
