import { absolute, lookup, type ShellEntry } from "../filesystem.helper";
import {
  failure,
  success,
  type Input,
  type InputContext,
  type ShellContext,
} from "./command.helper";
import { chainInput } from "./input.helper";

const completePath = (
  { fs, cwd, typed }: ShellContext & { typed: string },
  kind: "directory" | "file" | "all" = "file",
) => {
  const prefix = typed.slice(0, typed.lastIndexOf("/") + 1);
  const choices = [];
  for (const { file, name, directory } of fs.get(absolute(cwd, prefix)) ?? []) {
    if (!directory && (kind === "directory" || (kind === "file" && !file)))
      continue;
    choices.push(prefix + name + (directory ? "/" : ""));
  }
  if (typed === "~") choices.push("~/");
  if (typed === "." || typed === "..") choices.push(`${typed}/`);
  return choices;
};

const resolvePath = (
  { fs, cwd, authenticated, name }: InputContext,
  arg: string,
) => {
  const path = absolute(cwd, arg);
  const prefix = `${name}: ${arg}: `;
  if (!authenticated && (path === "dashboard" || path.startsWith("dashboard/")))
    return failure(`${prefix}Permission denied\nRun 'login' to authenticate.`);
  const entries = fs.get(path);
  const entry = lookup(fs, path);
  if (!entries && !entry) return failure(`${prefix}No such file or directory`);
  if (!entries && arg.endsWith("/")) return failure(`${prefix}Not a directory`);
  return success({ path, entries, file: entry?.file, prefix });
};

export const listPath = (): Input<{ arg: string; entries?: ShellEntry[] }> => ({
  usage: "[path]",
  complete: (context) => completePath(context, "all"),
  resolve: (context) => {
    const arg = context.args.join(" ") || ".";
    if (arg.startsWith("-")) return failure(context.usage);
    const result = resolvePath(context, arg);
    return result.ok ? success({ arg, entries: result.value.entries }) : result;
  },
});

export const directory = (): Input<string> => ({
  usage: "[directory]",
  complete: (context) => completePath(context, "directory"),
  resolve: (context) => {
    const result = resolvePath(context, context.args.join(" ") || "~");
    if (!result.ok) return result;
    const { entries, path, prefix } = result.value;
    return entries ? success(path) : failure(`${prefix}Not a directory`);
  },
});

export const filePath = (optional = false): Input<string> => ({
  usage: optional ? "[file]" : "<file>",
  complete: completePath,
  resolve: (context) => {
    const arg = context.args.join(" ");
    if (!arg) return optional ? success("") : failure(context.usage);
    const result = resolvePath(context, arg);
    if (!result.ok) return result;
    const { entries, file, prefix } = result.value;
    if (entries) return failure(`${prefix}Is a directory`);
    if (!file) return failure(`${prefix}Not a regular file`);
    return success(file.key);
  },
});

export const textFile = () =>
  chainInput(filePath(), async (path, { readFile }) => {
    const text = await readFile(path);
    return text === null ? failure("File no longer available.") : success(text);
  });
