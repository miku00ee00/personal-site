import { clamp } from "es-toolkit";
import { useAtom, useStore } from "jotai";
import { useRef, useState } from "react";

import { logout } from "#lib/server/actions/visitor.actions";
import { cat } from "#terminal/actions/file.actions";
import { readPublicFile } from "#terminal/browser/public-file.browser";
import type {
  FileNode,
  LocalFile,
  VirtualFile,
} from "#terminal/helpers/files.helper";

import { historyAtom, linesAtom, serialAtom } from "./bash.atom";
import {
  complete,
  fileSystem,
  interpret,
  safeCommand,
} from "./commands.helper";

export type ShellContext = Readonly<{
  files: readonly FileNode[];
  text: Record<LocalFile["key"] | VirtualFile["key"], string>;
  admin: boolean;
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
  { files, text: bodies, admin, cwd, env }: ShellContext,
  actions: ShellActions,
) => {
  const store = useStore();
  const [history, setHistory] = useAtom(historyAtom);
  const position = useRef(history.length);
  const draft = useRef("");
  const task = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [lines, setLines] = useAtom(linesAtom);
  const fs = fileSystem(files);

  const write = (command: string, text = "") => {
    const id = store.get(serialAtom) + 1;
    store.set(serialAtom, id);
    const line = { id, command, admin, cwd, text };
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
    const result = interpret(fs, cwd, command, admin, next, env);
    const output = (text: string) =>
      setLines((prev) =>
        prev.map((line) => (line.id === id ? { ...line, text } : line)),
      );
    const wait = async (
      action: (signal: AbortSignal) => Promise<string | void>,
    ) => {
      const controller = new AbortController();
      task.current = controller;
      setBusy(true);
      try {
        const text = await action(controller.signal);
        if (!controller.signal.aborted && text !== undefined) output(text);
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
        return actions.back();
      case "clear":
        return setLines([]);
      case "cat": {
        const { file } = result;
        if (file.kind === "text") return output(file.body);
        if (file.kind === "local" || file.kind === "virtual")
          return output(bodies[file.key]);
        return wait((signal) =>
          file.kind === "public"
            ? readPublicFile(file.href, signal)
            : cat(file.key),
        );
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
    task.current?.abort();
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
