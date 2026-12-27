import type { ReactNode } from "react";

import type { FileSystem } from "../filesystem.helper";

export type ShellContext = Readonly<{
  fs: FileSystem;
  authenticated: boolean;
  cwd: string;
  env: ReadonlyMap<string, string>;
  readFile: (key: string) => string | Promise<string | null>;
}>;

export type LiveOutput = {
  content: ReactNode;
  controls: readonly {
    label: string;
    description?: string;
    disabled?: boolean;
    keys: readonly string[];
    run: () => void;
  }[];
};

export type CommandContext = ShellContext & {
  line: string;
  clear: () => void;
  reset: () => void;
  display: (output: LiveOutput) => void;
  history: readonly string[];
  signal: AbortSignal;
};

export type InputContext = ShellContext & {
  name: string;
  args: readonly string[];
  usage: string;
  signal: AbortSignal;
};

type Complete = (
  context: ShellContext & {
    typed: string;
    args: readonly string[];
  },
) => readonly string[];

export type MaybePromise<T> = T | Promise<T>;
export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export const success = <T>(value: T): Result<T> => ({ ok: true, value });
export const failure = (error: string): Result<never> => ({ ok: false, error });

export type Input<T> = {
  usage: string;
  details?: string;
  complete?: Complete;
  redact?: (line: string) => string;
  resolve: (context: InputContext) => MaybePromise<Result<T>>;
};

type Handler<T> = (
  value: T,
  context: CommandContext,
) => MaybePromise<string | void>;

type CommandDefinition<T> = {
  name: string;
  aliases?: readonly string[];
  description: string;
  input: Input<T>;
  run: Handler<T>;
};

export type Command = {
  name: string;
  aliases: readonly string[];
  summary: string;
  manual: string;
  redact?: (line: string) => string;
  complete?: Complete;
  run: (
    context: CommandContext,
    args: readonly string[],
  ) => Promise<string | void>;
};

export const defineCommand = <T>({
  name,
  aliases = [],
  description,
  input,
  run,
}: CommandDefinition<T>): Command => {
  const syntax = [name, input.usage].filter(Boolean).join(" ");
  const summary = `${syntax.padEnd(20)} ${description}`;
  const manual = [`Usage: ${syntax}`, description, input.details]
    .filter(Boolean)
    .join("\n");

  return {
    name,
    aliases,
    summary,
    manual,
    redact: input.redact,
    complete: input.complete,
    run: async (context, args) => {
      if (context.signal.aborted) return;
      const { fs, cwd, authenticated, env, readFile, signal } = context;
      const result = await input.resolve({
        fs,
        cwd,
        authenticated,
        env,
        readFile,
        signal,
        name,
        args,
        usage: manual,
      });
      if (signal.aborted) return;
      return result.ok ? run(result.value, context) : result.error;
    },
  };
};
