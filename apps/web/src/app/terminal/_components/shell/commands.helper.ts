import {
  isReadable,
  type FileNode,
  type ReadableFile,
} from "#terminal/lib/files.helper";

import { publicEnvironment } from "./environment.helper";

const manual = new Map([
  ["ls", "ls [-a] [path]       List files"],
  ["tree", "tree [-aF] [/]       Return to the directory tree"],
  ["cd", "cd [directory]       Change directory (.. goes up, ~ goes home)"],
  ["pwd", "pwd                  Print working directory"],
  ["cat", "cat <file>           Print the contents of a file"],
  ["less", "less <file>          Read a file, q to return"],
  ["vim", "vim [file]           Open an editor, :w saves locally"],
  ["guestbook", "guestbook publish    Review and publish guestbook/new.md"],
  ["env", "env                  List public NestOS variables"],
  ["printenv", "printenv [name]      Print a public variable"],
  ["echo", "echo [text]          Print text and $VARIABLE values"],
  ["clear", "clear                Clear the screen"],
  ["help", "help                 List commands and shortcuts"],
  ["man", "man <command>        Show usage"],
  ["whoami", "whoami               Print current user"],
  ["date", "date                 Print local date and time"],
  ["login", "login [--passkey]    Sign in with an access token or passkey"],
  ["logout", "logout               End the admin session"],
  ["history", "history              Show recent commands"],
  ["reboot", "reboot               Restart NestOS"],
  ["like", "like                 Like this site"],
  ["lamp", "lamp on|off          Switch the desk lamp"],
  ["music", "music play|pause     Control playback"],
]);
const commands = [...manual.keys()];
const help = [...manual.values()].join("\n");
const options = new Map([
  ["login", ["--passkey"]],
  ["lamp", ["on", "off"]],
  ["music", ["play", "pause"]],
  ["man", commands],
  ["tree", ["-F", "-a", "-aF", "/"]],
  ["guestbook", ["publish"]],
]);

// Keep accidental login arguments out of both completion output and history.
export const safeCommand = (line: string) =>
  /^login\s/u.test(line.trim()) && line.trim() !== "login --passkey"
    ? "login"
    : line;

type Entry = { file: FileNode; name: string };
type FileSystem = Map<string, Entry[]>;

// URLs keep stable IDs. The shell also accepts readable, unambiguous names.
export const fileSystem = (files: readonly FileNode[]): FileSystem => {
  const directories: FileSystem = new Map();
  const visit = (key: string, children: readonly FileNode[]) => {
    const used = new Set<string>();
    const entries = children.map((file) => {
      const base = file.key.split("/").at(-1) ?? "";
      let name = base;
      if (file.kind === "document" || (file.kind === "text" && file.note)) {
        const stem = file.name
          .replace(/\.md$/iu, "")
          .replace(/[^\p{L}\p{M}\p{N}_.-]+/gu, "-")
          .replace(/^-+|-+$/gu, "")
          .slice(0, 100);
        name = `${stem || base}.md`;
        let n = 2;
        while (used.has(name)) name = `${stem || base}-${n++}.md`;
      }
      used.add(name);
      if (file.kind === "directory") visit(file.key, file.children);
      return { name, file };
    });
    directories.set(key, entries);
  };
  visit("", files);
  return directories;
};

const absolute = (cwd: string, path: string) => {
  const parts =
    path.startsWith("/") || path.startsWith("~/") || path === "~"
      ? []
      : cwd.split("/").filter(Boolean);
  for (const part of path.split("/")) {
    if (part === "..") parts.pop();
    else if (part && part !== "." && part !== "~") parts.push(part);
  }
  return parts.join("/");
};

const lookup = (fs: FileSystem, key: string) => {
  const slash = key.lastIndexOf("/");
  const name = key.slice(slash + 1);
  const entries = fs.get(slash < 0 ? "" : key.slice(0, slash));
  return (
    entries?.find((entry) => entry.name === name || entry.file.key === key) ??
    entries?.find((entry) => entry.file.name === name)
  );
};

const restricted = (key: string, admin: boolean) =>
  !admin && (key === "dashboard" || key.startsWith("dashboard/"));

export const complete = (
  fs: FileSystem,
  cwd: string,
  line: string,
  cursor: number,
  env = publicEnvironment("", false),
  showHidden = false,
) => {
  const left = line.slice(0, cursor);
  const start = left.search(/\S*$/u);
  const before = left.slice(0, start).trim();
  const typed = left.slice(start);
  const end = cursor + (line.slice(cursor).match(/^\S*/u)?.[0].length ?? 0);
  const [command, flag] = before.split(/\s+/u);
  let choices: string[] = [];
  if (!command) choices = commands;
  else if (!flag && options.has(command)) choices = options.get(command) ?? [];
  else if (command === "printenv") choices = [...env.keys()];
  else if (command === "echo" && typed.startsWith("$"))
    choices = Array.from(env.keys(), (key) => `$${key}`);
  else if (command === "ls" && typed.startsWith("-")) choices = ["-a"];
  else if (["cd", "cat", "less", "ls", "vim"].includes(command)) {
    const prefix = typed.slice(0, typed.lastIndexOf("/") + 1);
    const key = absolute(cwd, prefix);
    for (const { file, name } of fs.get(key) ?? []) {
      if (command === "cd" && file.kind !== "directory") continue;
      if (
        !showHidden &&
        flag !== "-a" &&
        name.startsWith(".") &&
        !typed.slice(prefix.length).startsWith(".")
      )
        continue;
      if (command !== "ls" && file.kind !== "directory" && !isReadable(file))
        continue;
      choices.push(prefix + name + (file.kind === "directory" ? "/" : ""));
    }
    if (typed === "~") choices.push("~/");
    if (typed === "." || typed === "..") choices.push(`${typed}/`);
  }
  const matches = choices.filter((choice) => choice.startsWith(typed));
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

type Result =
  | { type: "print"; text: string }
  | { type: "cd"; cwd: string }
  | { type: "cat" | "less"; file: ReadableFile }
  | { type: "login"; passkey: boolean }
  | { type: "music" | "lamp"; on: boolean }
  | { type: "tree"; hidden: boolean }
  | { type: "vim"; file?: ReadableFile }
  | { type: "clear" | "publish" | "like" | "logout" | "reboot" };

export const interpret = (
  fs: FileSystem,
  cwd: string,
  line: string,
  admin: boolean,
  history: readonly string[],
  env = publicEnvironment("", admin),
  showHidden = false,
): Result => {
  const [cmd, ...args] = line.trim().split(/\s+/u);
  const print = (text: string): Result => ({ type: "print", text });
  if (cmd === "?") return print(help);
  if (cmd === "miku" && !args.length)
    return print("39!  ( •̀ᴗ•́ )و  Thanks for visiting the nest.");
  const hint = manual.get(cmd);
  if (!hint) return print(`bash: ${cmd}: command not found`);
  const invalid = () => print(`Usage: ${hint}`);
  const flag = args.at(0) ?? "";
  if (
    (cmd === "ls" && flag === "-a") ||
    (cmd === "tree" && /^-(?:a[Ff]?|[Ff]a?)$/u.test(flag))
  )
    args.shift();
  const hidden = flag.startsWith("-") && flag.includes("a");
  const arg = args.join(" ");
  switch (cmd) {
    case "echo":
      return print(
        arg.replace(
          /\$([A-Za-z_][A-Za-z0-9_]*)/gu,
          (_, key: string) => env.get(key) ?? "",
        ),
      );
    case "env":
    case "printenv":
      if (arg) return cmd === "env" ? invalid() : print(env.get(arg) ?? "");
      return print(
        Array.from(env, ([key, value]) => `${key}=${value}`).join("\n"),
      );
    case "guestbook":
      return arg === "publish" ? { type: "publish" } : invalid();
    case "vim":
    case "cat":
    case "less":
    case "ls":
    case "cd": {
      if (!arg && cmd === "vim") return { type: "vim" };
      if (!arg && (cmd === "cat" || cmd === "less")) return invalid();
      const key = absolute(cwd, arg || (cmd === "cd" ? "~" : "."));
      if (restricted(key, admin))
        return print(
          `${cmd}: ${arg}: Permission denied\nRun 'login' to authenticate.`,
        );
      const dir = fs.get(key);
      const entry = lookup(fs, key);
      if (!dir && !entry)
        return print(`${cmd}: ${arg}: No such file or directory`);
      if (!dir && (cmd === "cd" || arg.endsWith("/")))
        return print(`${cmd}: ${arg}: Not a directory`);
      if (cmd === "cd") return { type: "cd", cwd: key };
      if (cmd === "ls")
        return print(
          dir
            ? dir
                .filter(
                  ({ name }) => showHidden || hidden || !name.startsWith("."),
                )
                .map(
                  ({ name, file }) =>
                    name + (file.kind === "directory" ? "/" : ""),
                )
                .join("  ")
            : arg,
        );
      if (!entry || dir) return print(`${cmd}: ${arg}: Is a directory`);
      if (!isReadable(entry.file))
        return print(`${cmd}: ${arg}: Not a regular file`);
      return { type: cmd, file: entry.file };
    }
    case "tree":
      return !arg || arg === "/" ? { type: "tree", hidden } : invalid();
    case "login":
      return !arg || arg === "--passkey"
        ? { type: "login", passkey: Boolean(arg) }
        : invalid();
    case "music":
    case "lamp":
      return options.get(cmd)?.includes(arg)
        ? { type: cmd, on: arg === "play" || arg === "on" }
        : invalid();
    case "man":
      return arg
        ? print(manual.get(arg) ?? `No manual entry for ${arg}`)
        : invalid();
  }
  if (arg) return invalid();
  switch (cmd) {
    case "whoami":
      return print(admin ? "admin" : "guest");
    case "pwd":
      return print(`/${cwd}`);
    case "help":
      return print(
        `${help}\n\nTab completes · ↑↓ history · Esc returns to tree`,
      );
    case "date":
      return print(new Date().toLocaleString("en-US"));
    case "history":
      return print(history.map((value, i) => `${i + 1}  ${value}`).join("\n"));
    case "logout":
      return admin ? { type: "logout" } : print("Already signed in as guest.");
    case "clear":
    case "like":
    case "reboot":
      return { type: cmd };
    default:
      return invalid();
  }
};
