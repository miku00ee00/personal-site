import { readFile } from "node:fs/promises";

import { createElement, isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, expect, test, vi } from "vitest";

import * as navigation from "#terminal/components/navigation/navigation.hook";
import * as preferences from "#terminal/components/workspace/preferences.hook";
import { publicEnvironment } from "#terminal/helpers/environment.helper";
import { createDirectory } from "#terminal/helpers/filesystem.helper";
import * as player from "#terminal/hooks/music.hook";
import { initSync } from "#wasm/wc";

import { createRegistry } from "./commands.helper";
import {
  type CommandContext,
  defineCommand,
  type LiveOutput,
} from "./commands/command.helper";
import { useCommands } from "./commands/commands.hook";
import { noInput } from "./commands/input.helper";
import { textFile } from "./commands/path.input";
import { fileSystem } from "./filesystem.helper";

beforeAll(async () => {
  const binary = await readFile("../../packages/wc-wasm/pkg/index_bg.wasm");
  initSync({ module: binary });
});

const posts = [
  { id: "first", title: "Hello World" },
  { id: "second", title: "Hello World" },
  { id: "third", title: "Hello again" },
  { id: "fourth", title: "随笔" },
];
const fs = fileSystem(createDirectory({ posts, thoughts: [], guestbook: [] }));
const terminal = {
  bash: vi.fn(() => {}),
  less: vi.fn(() => {}),
  vim: vi.fn(() => {}),
  tree: vi.fn(() => {}),
  auth: vi.fn(() => {}),
  reboot: vi.fn(() => {}),
  close: () => {},
  restartSession: () => {},
};
const lamp = vi.fn(() => {});
const music = vi.fn(() => "Playing");

const renderCommands = () => {
  const nav = vi
    .spyOn(navigation, "useTerminalNavigation")
    .mockReturnValue(terminal);
  const light = vi.spyOn(preferences, "useSwitchLamp").mockReturnValue(lamp);
  const audio = vi.spyOn(player, "useMusic").mockReturnValue({
    music,
    playback: undefined,
  });
  let registry: ReturnType<typeof useCommands> | undefined;
  const Probe = () => {
    registry = useCommands();
    return null;
  };
  try {
    renderToStaticMarkup(createElement(Probe));
    if (!registry) throw new Error("Expected a command registry");
    return registry;
  } finally {
    nav.mockRestore();
    light.mockRestore();
    audio.mockRestore();
  }
};
const { execute, complete, safeCommand } = renderCommands();

const context = (cwd = "", authenticated = false) =>
  ({
    fs,
    cwd,
    authenticated,
    env: publicEnvironment("", authenticated),
    history: [],
    signal: new AbortController().signal,
    readFile: vi.fn((key: string) => key),
    clear: vi.fn(() => {}),
    reset: vi.fn(() => {}),
    display: vi.fn((_output: LiveOutput) => {}),
  }) satisfies Omit<CommandContext, "line">;

const tab = (line: string, cwd = "") =>
  complete(context(cwd), line, line.length);
const run = (line: string, cwd = "", authenticated = false) =>
  execute(context(cwd, authenticated), line);

test.each([
  ["login --p", "login --passkey "],
  ["music pl", "music play "],
  ["lamp of", "lamp off "],
  ["bird --a", "bird --auto "],
  ["snake --a", "snake --auto "],
])("Tab completes options for %s", (line, expected) => {
  expect(tab(line).value).toBe(expected);
});
test("Tab completes commands and preserves text after the caret", () => {
  expect(tab("pw").value).toBe("pwd ");
  expect(tab("log").matches).toEqual(["login", "logout"]);
  expect(tab("lamp o").matches).toEqual(["on", "off"]);
  expect(complete(context(), "ca README.md", 2)).toMatchObject({
    value: "cat README.md",
    cursor: 3,
  });
  expect(tab("nope").value).toBe("nope");
});

test("file completion preserves prefixes, case, Unicode and directory constraints", () => {
  expect(tab("cd ").matches).toEqual(["posts/", "thoughts/", "guestbook/"]);
  expect(tab("cd ./p").value).toBe("cd ./posts/");
  expect(tab("cat ../R", "posts").value).toBe("cat ../README.md ");
  expect(tab("less ~/posts/H").value).toBe("less ~/posts/Hello-");
  expect(tab("less /posts/随").value).toBe("less /posts/随笔.md ");
  expect(tab("vim guestbook/n").value).toBe("vim guestbook/new.md ");
  expect(tab("cat read").matches).toEqual([]);
});

test("the repository shortcut is a readable file in the shell", async () => {
  expect(await run("ls")).toContain("repository.url");
  expect(tab("cat rep").value).toBe("cat repository.url ");
  const ctx = context("posts");
  await execute(ctx, "cat ../repository.url");
  expect(ctx.readFile).toHaveBeenCalledWith("repository.url");
});

test("help, man, --help and completion expose the same commands", async () => {
  const help = await run("help");
  expect(await run("?")).toBe(help);
  expect(await run("? --help")).toBe(await run("man help"));
  expect(await run("man ?")).toBe(await run("man help"));
  const names = tab("").matches;
  expect(names).toContain("bird");
  expect(names).not.toContain("snake");
  expect(names).not.toContain("?");
  expect(tab("man ").matches).toEqual(names);
  const listing = String(help).split("\n\n")[0].split("\n");
  expect(listing.map((line) => line.split(" ")[0])).toEqual(names);
  for (const name of names) {
    const manual = await run(`man ${name}`);
    expect(String(manual).startsWith(`Usage: ${name}`)).toBe(true);
    expect(await run(`${name} --help`)).toBe(manual);
    expect(tab(`${name} --h`).value).toBe(`${name} --help `);
  }
});

test("registration rejects duplicate names and reserved aliases", () => {
  const command = (name: string, aliases?: readonly string[]) =>
    defineCommand({
      name,
      aliases,
      description: "Test",
      input: noInput(),
      run: () => "",
    });
  expect(() => createRegistry([command("a"), command("a")])).toThrow(
    "Duplicate",
  );
  expect(() => createRegistry([command("a", ["b"]), command("b")])).toThrow(
    "Duplicate",
  );
  expect(() =>
    createRegistry([command("a", ["c"]), command("b", ["c"])]),
  ).toThrow("Duplicate");
  for (const name of ["help", "man", "?"])
    expect(() => createRegistry([command(name)])).toThrow("Duplicate");
});

test("--help bypasses parsing and execution only as a sole argument", async () => {
  const input = noInput();
  const resolve = vi.fn(input.resolve);
  const handler = vi.fn(() => "ok");
  const command = defineCommand({
    name: "probe",
    description: "Exercise help",
    input: { ...input, resolve },
    run: handler,
  });
  const registry = createRegistry([command]);
  expect(await registry.execute(context(), "probe --help")).toBe(
    command.manual,
  );
  expect(resolve).not.toHaveBeenCalled();
  expect(handler).not.toHaveBeenCalled();
  expect(await registry.execute(context(), "probe")).toBe("ok");
  expect(await run("pwd")).toBe("/");
  expect(await run("echo --help text")).toBe("--help text");
  expect(await run("echo text --help")).toBe("text --help");
  expect(tab("echo text --h").matches).toEqual([]);
  expect(complete(context(), "echo --h text", 8).matches).toEqual([]);
  expect(await run("unknown --help")).toBe("bash: unknown: command not found");
  expect(safeCommand("login --help")).toBe("login --help");
  expect(safeCommand("login --help private-value")).toBe("login");
});

test("removed commands have no manual, completion or handler", async () => {
  for (const name of [
    "env",
    "printenv",
    "whoami",
    "date",
    "like",
    "guestbook",
  ]) {
    expect(tab("").matches).not.toContain(name);
    expect(await run(`man ${name}`)).toBe(`No manual entry for ${name}`);
    expect(await run(name)).toBe(`bash: ${name}: command not found`);
  }
  expect(await run("guestbook publish")).toContain("command not found");
});

test("miku is public and keeps its one-line greeting", async () => {
  expect(await run("echo $SECRET")).toContain("miku");
  expect(tab("mi").value).toBe("miku ");
  expect(await run("man miku")).toContain("Say hello to Miku");
  expect(await run("miku")).toBe("∬(˶ᵔᴗᵔ˶)∬  39! ♪");
});

test("wc uses the shell manual and completes flags and paths", async () => {
  expect(await run("help")).toContain("wc [-lwmc]");
  const manual = await run("man wc");
  expect(manual).toContain("-m  Unicode characters");
  expect(manual).toContain("Try wc -m README.md");
  for (const line of ["wc", "wc -l", "wc --help"])
    expect(await run(line)).toBe(manual);
  expect(tab("wc -l -").matches).not.toContain("--help");
  expect(tab("wc").value).toBe("wc ");
  expect(tab("man wc").value).toBe("man wc ");
  expect(tab("wc -").matches).toEqual(["-l", "-w", "-m", "-c", "--help"]);
  expect(tab("wc --").value).toBe("wc --help ");
  expect(tab("wc -l ../R", "posts").value).toBe("wc -l ../README.md ");
  expect(tab("wc posts/随").value).toBe("wc posts/随笔.md ");
});

test("wc passes flags and resolved text to the checked-in Wasm", async () => {
  const ctx = context("posts");
  ctx.readFile.mockReturnValue("猫　🐾\n");
  expect(await execute(ctx, "wc -lm -c 随笔.md")).toBe("1 4 11");
  expect(ctx.readFile).toHaveBeenCalledWith("posts/fourth");
  for (const key of [
    "README.md",
    ".env",
    ".nestrc",
    "guestbook/new.md",
    "posts/first",
  ]) {
    expect(await run(`cat ${key}`)).toBe(key);
    expect(await run(`wc ${key}`)).toBe(`0 1 ${key.length}`);
  }
});

test("snake remains an alias for Hungry Bird", async () => {
  const manual = await run("man bird");
  expect(manual).toContain("Play Hungry Bird");
  expect(await run("man snake")).toBe(manual);
  expect(await run("snake --help")).toBe(manual);
  expect(tab("sn").value).toBe("snake ");
  expect(tab("man sn").value).toBe("man snake ");
  expect(tab("snake --s").value).toBe("snake --speed ");
});

test("bird rejects invalid options before starting", async () => {
  const ctx = context();
  expect(tab("bi").value).toBe("bird ");
  const manual = await run("man bird");
  expect(manual).toContain("Width 8–32, height 6–20");
  expect(manual).toContain("M to toggle autoplay");
  expect(manual).toContain("Both modes support 0.5–128×");
  expect(tab("bird --auto -").matches).toEqual(["--speed"]);
  expect(tab("bird --s").value).toBe("bird --speed ");
  for (const args of [
    "--auto --auto",
    "--speed",
    "--speed dog",
    "--speed 0.4",
    "--speed 129",
    "--speed 2 --speed 3",
    "--auto --speed 129",
    "--speed 1e1 --auto",
    "--auto 33x20",
    "--unknown",
    "extra",
    "12",
    "7x6",
    "8x5",
    "33 20",
    "32x21",
    "8.5x7",
    "8x6 extra",
  ]) {
    expect(await execute(ctx, `bird ${args}`)).toBe(manual);
  }
  expect(ctx.display).not.toHaveBeenCalled();
});

test.each([
  ["bird", 16, 12, 1],
  ["bird 8x6", 8, 6, 1],
  ["bird 13×9", 13, 9, 1],
  ["bird 18 x 10", 18, 10, 1],
  ["bird 24 16", 24, 16, 1],
  ["bird 32X20", 32, 20, 1],
  ["bird --auto", 16, 12, 1],
  ["bird --auto 13x9", 13, 9, 1],
  ["bird 8 6 --auto", 8, 6, 1],
  ["bird --auto --speed 64 32x20", 32, 20, 64],
  ["bird --auto --speed 128 8x6", 8, 6, 128],
  ["snake --auto --speed 128 8x6", 8, 6, 128],
  ["bird --speed 2.25 8x6", 8, 6, 2.25],
  ["bird --speed 5", 16, 12, 5],
  ["bird --speed 128 8x6", 8, 6, 128],
  ["bird --speed 16 --auto", 16, 12, 16],
] as const)(
  "%s mounts one live game until cancelled",
  async (command, width, height, speed) => {
    const ctx = context();
    const controller = new AbortController();
    const first = Promise.withResolvers<LiveOutput>();
    ctx.display.mockImplementationOnce(first.resolve);
    const pending = execute({ ...ctx, signal: controller.signal }, command);
    const { content } = await first.promise;
    controller.abort();
    await pending;
    expect(ctx.display).toHaveBeenCalledTimes(1);
    if (!isValidElement(content)) throw new Error("Expected live output");
    expect(content.props).toMatchObject({
      width,
      height,
      speed,
      auto: command.includes("--auto"),
    });
    expect(await run("echo ready")).toBe("ready");
  },
);

test("invalid flags, paths and help never read a file", async () => {
  const ctx = context();
  for (const command of ["wc", "wc -l", "wc -x README.md", "wc - README.md"])
    expect(await execute(ctx, command)).toMatch(/^Usage: wc/);
  expect(await execute(ctx, "wc --help")).toContain("Newlines");
  for (const key of ["missing", "posts/", "auth", "dashboard"]) {
    const cat = await execute(ctx, `cat ${key}`);
    expect(await execute(ctx, `wc -l ${key}`)).toBe(
      String(cat).replace(/^cat/u, "wc"),
    );
  }
  expect(ctx.readFile).not.toHaveBeenCalled();
});

test("stale files and cancelled reads skip the command body", async () => {
  const ctx = context();
  const controller = new AbortController();
  const body = vi.fn(() => "done");
  const command = defineCommand({
    name: "test",
    description: "Test file reading",
    input: textFile(),
    run: body,
  });
  const call = (read: CommandContext["readFile"]) =>
    command.run(
      {
        ...ctx,
        signal: controller.signal,
        readFile: read,
        line: "test README.md",
      },
      ["README.md"],
    );
  expect(await call(async () => null)).toBe("File no longer available.");
  const { promise, resolve } = Promise.withResolvers<string>();
  const read = vi.fn(() => promise);
  const pending = call(read);
  await Promise.resolve();
  expect(read).toHaveBeenCalledTimes(1);
  controller.abort();
  resolve("body");
  expect(await pending).toBeUndefined();
  expect(await call(read)).toBeUndefined();
  expect(read).toHaveBeenCalledTimes(1);
  expect(body).not.toHaveBeenCalled();
});

test("the shell index stores each folder's children only under its own path", async () => {
  expect(fs.get("")?.find(({ name }) => name === "posts")).toEqual({
    name: "posts",
    directory: true,
  });
  expect(fs.get("posts")).toHaveLength(posts.length);
  expect(await run("ls")).toContain("posts/");
  expect(tab("cat ").matches).not.toContain("dashboard");
});

test("ls, cat and less agree on filenames, including duplicate titles and IDs", async () => {
  const ctx = context("posts");
  const list = await run("ls posts");
  if (typeof list !== "string") throw new Error("Expected a directory listing");
  const paths = list.split("  ");
  expect(new Set(paths).size).toBe(posts.length);
  for (const [index, name] of paths.entries()) {
    const key = `posts/${posts[index].id}`;
    await execute(ctx, `less ${name}`);
    expect(terminal.less).toHaveBeenLastCalledWith(key);
    expect(await run(`cat /${key}`)).toBe(key);
  }
  await execute(ctx, "cd ..");
  expect(terminal.bash).toHaveBeenCalledWith("");
  expect(await run("cd README.md")).toBe("cd: README.md: Not a directory");
  expect(await run("cat ./posts/")).toBe("cat: ./posts/: Is a directory");
});

test("guest commands respect the dashboard boundary", async () => {
  expect(await run("echo $USER")).toBe("guest");
  expect(await run("echo $USER", "", true)).toBe("admin");
  expect(await run("cd dashboard")).toBe(
    "cd: dashboard: Permission denied\nRun 'login' to authenticate.",
  );
  expect(await run("ls ../dashboard", "posts")).toBe(
    "ls: ../dashboard: Permission denied\nRun 'login' to authenticate.",
  );
  expect(await run("cd /dashboard", "", true)).toBe(
    "cd: /dashboard: Not a directory",
  );
  expect(await run("cat auth")).toBe("cat: auth: Not a regular file");
  expect(await run("vim dashboard", "", true)).toBe(
    "vim: dashboard: Not a regular file",
  );
  const ctx = context();
  await execute(ctx, "login --passkey");
  expect(terminal.auth).toHaveBeenCalledWith(true);
  expect(safeCommand("login --passkey")).toBe("login --passkey");
  expect(safeCommand("  login  private-value")).toBe("login");
  expect(await execute(ctx, "login private-value")).toMatch(/^Usage: login/);
  expect(terminal.auth).toHaveBeenCalledTimes(1);
});

test("dotfiles and variables are virtual, discoverable and completable", async () => {
  const all = await run("ls");
  expect(all).toContain(".env  .nestrc");
  expect(await run("ls -a")).toMatch(/^Usage: ls \[path\]/);
  expect(tab("ls -").matches).toEqual(["--help"]);
  const ctx = context();
  await execute(ctx, "tree");
  expect(await execute(ctx, "tree -aF /")).toMatch(/^Usage: tree/);
  expect(await execute(ctx, "tree -x")).toMatch(/^Usage: tree/);
  expect(terminal.tree).toHaveBeenCalledTimes(1);
  expect(tab("vim .n").value).toBe("vim .nestrc ");
  expect(tab("cat ").matches).toContain(".env");
  expect(tab("cat ").matches).toContain(".nestrc");
  expect(tab("echo $US").value).toBe("echo $USER ");
  expect(await run("echo $AUTH_TOKEN")).toBe("");
  expect(await run("echo $USER $AUTH_TOKEN", "", true)).toBe("admin ");
  expect(await run("coffee")).toBe("bash: coffee: command not found");
});

test("the guestbook draft stays accessible through file commands", async () => {
  await run("vim");
  expect(terminal.vim).toHaveBeenLastCalledWith("");
  await run("vim README.md");
  expect(terminal.vim).toHaveBeenLastCalledWith("README.md");
  expect(await run("cat new.md", "guestbook")).toBe("guestbook/new.md");
  await run("less new.md", "guestbook");
  expect(terminal.less).toHaveBeenLastCalledWith("guestbook/new.md");
  await run("vim new.md", "guestbook");
  expect(terminal.vim).toHaveBeenLastCalledWith("guestbook/new.md");
});

test("reboot resets shell state and returns to startup", async () => {
  const ctx = context();
  await execute(ctx, "reboot");
  expect(ctx.reset).toHaveBeenCalledTimes(1);
  expect(terminal.reboot).toHaveBeenCalledTimes(1);
});

test("site commands validate input before invoking shell actions", async () => {
  const ctx = context();
  expect(await execute(ctx, "lamp on")).toBe("lamp on");
  expect(lamp).toHaveBeenCalledWith(true);
  expect(await execute(ctx, "music play")).toBe("Playing");
  expect(music).toHaveBeenCalledWith(true);
  expect(await execute(ctx, "music play extra")).toMatch(/^Usage: music/);
  expect(music).toHaveBeenCalledTimes(1);
  expect(await execute(ctx, "clear extra")).toMatch(/^Usage: clear/);
  expect(ctx.clear).not.toHaveBeenCalled();
  await execute(ctx, "clear");
  expect(ctx.clear).toHaveBeenCalledTimes(1);
});
