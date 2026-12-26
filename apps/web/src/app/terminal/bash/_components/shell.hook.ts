import { clamp } from "es-toolkit";
import { useAtom, useStore } from "jotai";
import { useLayoutEffect, useRef, useState } from "react";

import { historyAtom, linesAtom, serialAtom } from "./bash.atom";
import type { LiveOutput, ShellContext } from "./commands/command.helper";
import { useCommands } from "./commands/commands.hook";

export const useShell = (context: ShellContext) => {
  const { complete, execute, safeCommand } = useCommands();
  const { authenticated, cwd } = context;
  const store = useStore();
  const [history, setHistory] = useAtom(historyAtom);
  const position = useRef(history.length);
  const draft = useRef("");
  const task = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState<LiveOutput>();
  const [lines, setLines] = useAtom(linesAtom);

  useLayoutEffect(() => () => task.current?.abort(), []);

  const write = (command: string, text = "") => {
    const id = store.get(serialAtom) + 1;
    store.set(serialAtom, id);
    const line = { id, command, authenticated, cwd, text };
    setLines((prev) => [...prev.slice(-149), line]);
    return line.id;
  };
  const clear = () => setLines([]);
  const reset = () => {
    setHistory([]);
    position.current = 0;
    clear();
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
    const controller = new AbortController();
    task.current = controller;
    setBusy(true);
    const output = (text: string) => {
      if (controller.signal.aborted) return;
      setLines((prev) =>
        prev.map((line) => (line.id === id ? { ...line, text } : line)),
      );
    };
    try {
      const text = await execute(
        {
          ...context,
          clear,
          reset,
          history: next,
          signal: controller.signal,
          display: (output) => {
            if (!controller.signal.aborted) setLive(output);
          },
        },
        command,
      );
      if (text !== undefined) output(text);
    } catch {
      output("Request failed. Try again.");
    } finally {
      if (task.current === controller) {
        task.current = null;
        setLive(undefined);
        setBusy(false);
      }
    }
  };

  const cancel = () => {
    task.current?.abort();
    task.current = null;
    setLive(undefined);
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
    const result = complete(context, line, cursor);
    if (list && result.matches.length !== 1)
      write(safeCommand(line), result.matches.join("  ") || "No matches");
    return result;
  };
  return {
    lines,
    live,
    busy,
    run,
    cancel,
    clear,
    recall,
    suggest,
  };
};
