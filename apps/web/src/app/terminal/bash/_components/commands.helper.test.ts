import { expect, test } from "bun:test";

import { localFile, type ReadableFile } from "#terminal/helpers/files.helper";

import {
  complete,
  fileSystem,
  interpret,
  safeCommand,
} from "./commands.helper";

const article = (id: string, name: string): ReadableFile => ({
  key: `posts/${id}`,
  name,
  kind: "document",
});
const posts = [
  article("first", "Hello World"),
  article("second", "Hello World"),
  article("third", "Hello again"),
  article("fourth", "随笔"),
];
const fs = fileSystem([
  { kind: "virtual", key: "README.md", name: "README.md" },
  { kind: "directory", key: "posts", name: "posts/", children: posts },
  { kind: "auth", key: "auth", name: "auth", href: "/auth" },
  { kind: "link", key: "dashboard", name: "dashboard", href: "/dashboard" },
  { kind: "virtual", key: ".env", name: ".env" },
  localFile(".nestrc"),
  {
    kind: "directory",
    key: "guestbook",
    name: "guestbook/",
    children: [localFile("guestbook/new.md")],
  },
]);
const tab = (line: string, cwd = "") => complete(fs, cwd, line, line.length);
const run = (line: string, cwd = "", admin = false) =>
  interpret(fs, cwd, line, admin, [line]);

test.each([
  ["login -", "login --passkey "],
  ["music pl", "music play "],
  ["lamp of", "lamp off "],
  ["guestbook p", "guestbook publish "],
])("Tab completes options for %s", (line, expected) => {
  expect(tab(line).value).toBe(expected);
});
test("Tab completes commands and preserves text after the caret", () => {
  expect(tab("who").value).toBe("whoami ");
  expect(tab("log").matches).toEqual(["login", "logout"]);
  expect(tab("lamp o").matches).toEqual(["on", "off"]);
  expect(complete(fs, "", "ca README.md", 2)).toMatchObject({
    value: "cat README.md",
    cursor: 3,
  });
  expect(tab("nope").value).toBe("nope");
});

test("file completion preserves prefixes, case, Unicode and directory constraints", () => {
  expect(tab("cd ").matches).toEqual(["posts/", "guestbook/"]);
  expect(tab("cd ./p").value).toBe("cd ./posts/");
  expect(tab("cat ../R", "posts").value).toBe("cat ../README.md ");
  expect(tab("less ~/posts/H").value).toBe("less ~/posts/Hello-");
  expect(tab("less /posts/随").value).toBe("less /posts/随笔.md ");
  expect(tab("vim guestbook/n").value).toBe("vim guestbook/new.md ");
  expect(tab("cat r").matches).toEqual([]);
});

test("the shell index stores each folder's children only under its own path", () => {
  expect(fs.get("")?.find(({ name }) => name === "posts")).toEqual({
    name: "posts",
    directory: true,
  });
  expect(fs.get("posts")).toHaveLength(posts.length);
  expect(run("ls").type).toBe("print");
  expect(tab("cat ").matches).not.toContain("dashboard");
});

test("ls, cat and less agree on filenames, including duplicate titles and IDs", () => {
  const list = run("ls posts");
  expect(list.type).toBe("print");
  if (list.type !== "print") return;
  const names = list.text.split("  ");
  expect(new Set(names).size).toBe(posts.length);
  for (const [index, name] of names.entries()) {
    expect(run(`less ${name}`, "posts")).toEqual({
      type: "less",
      file: posts[index],
    });
    expect(run(`cat /${posts[index].key}`)).toEqual({
      type: "cat",
      file: posts[index],
    });
  }
  expect(run("cd ..", "posts")).toEqual({ type: "cd", cwd: "" });
  expect(run("cd README.md")).toMatchObject({
    text: "cd: README.md: Not a directory",
  });
  expect(run("cat ./posts/")).toMatchObject({
    text: "cat: ./posts/: Is a directory",
  });
});

test("guest commands respect the dashboard boundary", () => {
  expect(run("whoami")).toMatchObject({ text: "guest" });
  expect(run("whoami", "", true)).toMatchObject({ text: "admin" });
  expect(run("cd dashboard")).toMatchObject({
    text: "cd: dashboard: Permission denied\nRun 'login' to authenticate.",
  });
  expect(run("ls ../dashboard", "posts")).toMatchObject({
    text: "ls: ../dashboard: Permission denied\nRun 'login' to authenticate.",
  });
  expect(run("cd /dashboard", "", true)).toMatchObject({
    text: "cd: /dashboard: Not a directory",
  });
  expect(run("cat auth")).toMatchObject({
    text: "cat: auth: Not a regular file",
  });
  expect(run("vim dashboard", "", true)).toMatchObject({
    text: "vim: dashboard: Not a regular file",
  });
  expect(run("login --passkey")).toEqual({ type: "login", passkey: true });
  expect(safeCommand("login --passkey")).toBe("login --passkey");
  expect(safeCommand("  login  private-value")).toBe("login");
});

test("dotfiles and variables are virtual, discoverable and completable", () => {
  const all = run("ls");
  expect(all.type === "print" && all.text.includes(".env  .nestrc")).toBe(true);
  expect(run("ls -a")).toEqual(all);
  expect(run("tree")).toEqual({ type: "tree" });
  expect(run("tree -aF /")).toEqual(run("tree"));
  expect(tab("vim .n").value).toBe("vim .nestrc ");
  expect(tab("cat ").matches).toContain(".env");
  expect(tab("cat ").matches).toContain(".nestrc");
  expect(tab("printenv USE").value).toBe("printenv USER ");
  expect(tab("echo $US").value).toBe("echo $USER ");
  expect(run("printenv ADMIN_TOKEN")).toMatchObject({ text: "" });
  expect(run("echo $USER $ADMIN_TOKEN", "", true)).toMatchObject({
    text: "admin ",
  });
  expect(run("coffee")).toMatchObject({
    text: "bash: coffee: command not found",
  });
});

test("file operations do not implicitly run guestbook actions", () => {
  expect(run("vim")).toEqual({ type: "vim" });
  expect(run("vim README.md")).toMatchObject({
    type: "vim",
    file: { key: "README.md" },
  });
  for (const command of ["cat", "less", "vim"]) {
    expect(run(`${command} new.md`, "guestbook")).toMatchObject({
      type: command,
      file: { key: "guestbook/new.md" },
    });
  }
  expect(run("guestbook publish")).toEqual({ type: "publish" });
});
