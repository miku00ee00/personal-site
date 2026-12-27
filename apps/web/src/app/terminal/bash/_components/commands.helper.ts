import {
  defineCommand,
  failure,
  success,
  type Command,
  type CommandContext,
  type ShellContext,
} from "./commands/command.helper";
import { noInput } from "./commands/input.helper";

export const createRegistry = (definitions: readonly Command[]) => {
  const commands = new Map<string, Command>();
  const completeNames = (typed: string) =>
    typed ? [...commands.keys()] : names;

  const help = defineCommand({
    name: "help",
    aliases: ["?"],
    description: "List commands and shortcuts",
    input: noInput(),
    run: () =>
      `${listing}\n\nTab completes · ↑↓ history · Esc returns to tree\nman <command> or <command> --help for usage`,
  });
  const man = defineCommand({
    name: "man",
    description: "Show usage",
    input: {
      usage: "<command>",
      complete: ({ args, typed }) => (args.length ? [] : completeNames(typed)),
      resolve: ({ args, usage }) =>
        args.length ? success(args.join(" ")) : failure(usage),
    },
    run: (name) => commands.get(name)?.manual ?? `No manual entry for ${name}`,
  });

  const registered: Command[] = [...definitions, help, man];
  for (const command of registered) {
    for (const name of [command.name, ...command.aliases]) {
      if (commands.has(name))
        throw new Error(`Duplicate command or alias: ${name}`);
      commands.set(name, command);
    }
  }
  const names = registered.map((command) => command.name);
  const listing = registered.map((command) => command.summary).join("\n");

  const parse = (line: string) => {
    const [name, ...args] = line.trim().split(/\s+/u);
    const wantsHelp = args.length === 1 && args[0] === "--help";
    return { name, args, command: commands.get(name), wantsHelp };
  };

  const safeCommand = (line: string) => {
    const { command, wantsHelp } = parse(line);
    return wantsHelp ? line : (command?.redact?.(line) ?? line);
  };

  const execute = (context: Omit<CommandContext, "line">, line: string) => {
    const { name, args, command, wantsHelp } = parse(line);
    if (!command) return `bash: ${name}: command not found`;
    if (wantsHelp) return command.manual;
    return command.run({ ...context, line }, args);
  };

  const complete = (context: ShellContext, line: string, cursor: number) => {
    const left = line.slice(0, cursor);
    const start = left.search(/\S*$/u);
    const before = left.slice(0, start).trim();
    const typed = left.slice(start);
    const end = cursor + (line.slice(cursor).match(/^\S*/u)?.[0].length ?? 0);
    const { name, args, command } = parse(before);
    const choices = name
      ? (command?.complete?.({ ...context, typed, args }) ?? [])
      : completeNames(typed);
    const matches = choices.filter((choice) => choice.startsWith(typed));
    if (
      command &&
      !args.length &&
      !line.slice(end).trim() &&
      typed.startsWith("-") &&
      "--help".startsWith(typed)
    )
      matches.push("--help");
    let prefix = matches[0] ?? typed;
    for (const match of matches) {
      while (!match.startsWith(prefix)) prefix = prefix.slice(0, -1);
    }
    const suffix = line.slice(end);
    const space =
      matches.length === 1 && !prefix.endsWith("/") && !suffix ? " " : "";
    const replacement = left.slice(0, start) + prefix + space;
    return {
      matches,
      value: matches.length ? replacement + suffix : line,
      cursor: matches.length ? replacement.length : cursor,
    };
  };

  return { execute, complete, safeCommand };
};
