import { clamp } from "es-toolkit";
import { useRef, useState } from "react";

import { like, logout } from "#lib/server/actions/visitor.actions";
import type { FileNode } from "#terminal/lib/files.helper";
import { fileText, readFile } from "#terminal/lib/public-file.browser";

import {
  complete,
  fileSystem,
  interpret,
  safeCommand,
} from "./commands.helper";

export type ShellContext = Readonly<{
  files: readonly FileNode[];
  admin: boolean;
  cwd: string;
  env: Map<string, string>;
  showHidden: boolean;
}>;

export type ShellActions = Readonly<{
  cd: (path: string) => void;
  lamp: (on: boolean) => void;
  music: (playing: boolean) => string;
  open: (program: "less" | "vim", file: string) => void;
  login: (passkey: boolean, output: (message: string) => void) => void;
  publish: () => void;
  back: (hidden?: boolean) => void;
  reboot: () => void;
  setLikes: (count: number) => void;
}>;

type Line = {
  id: number;
  command: string;
  admin: boolean;
  cwd: string;
  text: string;
};

export const useShell = (
  { files, admin, cwd, env, showHidden }: ShellContext,
  actions: ShellActions,
) => {
  const history = useRef<string[]>([]);
  const position = useRef(0);
  const draft = useRef("");
  const serial = useRef(0);
  const task = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const fs = fileSystem(files);

  const write = (command: string, text = "") => {
    const line = { id: ++serial.current, command, admin, cwd, text };
    setLines((prev) => [...prev.slice(-149), line]);
    return line.id;
  };
  const run = async (raw: string) => {
    if (task.current) return;
    const command = raw.trim();
    const safe = safeCommand(command);
    if (command) history.current = [...history.current.slice(-99), safe];
    position.current = history.current.length;
    draft.current = "";
    const id = write(safe);
    if (!command) return;
    const result = interpret(
      fs,
      cwd,
      command,
      admin,
      history.current,
      env,
      showHidden,
    );
    const output = (text: string) =>
      setLines((prev) =>
        prev.map((line) => (line.id === id ? { ...line, text } : line)),
      );
    const wait = async (action: (signal: AbortSignal) => Promise<string>) => {
      const controller = new AbortController();
      task.current = controller;
      setBusy(true);
      try {
        const text = await action(controller.signal);
        if (!controller.signal.aborted) output(text);
      } catch {
        if (!controller.signal.aborted) output("Request failed. Try again.");
      } finally {
        if (task.current === controller) {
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
        return actions.back(result.hidden);
      case "clear":
        return setLines([]);
      case "cat":
        return wait(async (signal) =>
          fileText(await readFile(result.file, signal)),
        );
      case "less":
      case "vim":
        return actions.open(result.type, result.file?.key ?? "");
      case "login":
        return actions.login(result.passkey, output);
      case "publish":
        return actions.publish();
      case "logout":
        return wait(async () => {
          await logout();
          return "Signed out.";
        });
      case "like":
        return wait(async () => {
          actions.setLikes(await like());
          return "♥ Thanks for the love!";
        });
      case "reboot":
        history.current = [];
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
    task.current?.abort();
    task.current = null;
    setBusy(false);
    write("^C");
    position.current = history.current.length;
  };
  const recall = (line: string, step: number) => {
    const end = history.current.length;
    if (position.current === end) draft.current = line;
    position.current = clamp(position.current + step, 0, end);
    return history.current[position.current] ?? draft.current;
  };
  const suggest = (line: string, cursor: number, list: boolean) => {
    const result = complete(fs, cwd, line, cursor, env, showHidden);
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
