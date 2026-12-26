import { expect, test } from "bun:test";

import {
  parseTerminalHash,
  parseTerminalPath,
  rootLocation,
  resolveFile,
  terminalHash,
  terminalPath,
} from "./location.helper";

test.each([
  "/bash?cwd=posts",
  "/tree?open=posts",
  "/less/posts/post_1",
  "/less/thoughts/entry-1",
  "/less/README.md",
  "/less/repository.url",
  "/vim/guestbook/new.md",
  "/vim/.nestrc",
  "/vim",
  "/auth",
])("the desk and standalone terminal share the program path %s", (path) => {
  const target = parseTerminalHash(`#${path}`);
  expect(terminalPath(target)).toBe(`/terminal${path}`);
  expect(terminalHash(target)).toBe(`#${path}`);
  const url = new URL(terminalPath(target), "https://example.org");
  expect(
    parseTerminalPath(
      url.pathname.slice("/terminal/".length),
      url.searchParams,
    ),
  ).toEqual(target);
});

test("zoom belongs to the desk and embed belongs to the iframe", () => {
  const tree = parseTerminalHash(
    "#/tree?open=thoughts,posts,private,posts&zoom=1",
  );
  expect(terminalHash(tree)).toBe("#/tree?open=posts,thoughts&zoom=1");
  expect(terminalPath(tree, true)).toBe(
    "/terminal/tree?open=posts,thoughts&embed=1",
  );
  expect(terminalPath(tree)).toBe("/terminal/tree?open=posts,thoughts");
  expect(terminalPath(parseTerminalHash("#/less/.env?zoom=1"), true)).toBe(
    "/terminal/less/.env?embed=1",
  );
  expect(terminalHash({ ...rootLocation, zoom: true })).toBe("#/?zoom=1");
  expect(terminalPath(rootLocation, true)).toBe("/terminal?embed=1");
});

test("only virtual files and known folders can become program arguments", () => {
  for (const path of [
    "README.md",
    "posts",
    "posts/post_1",
    "shell",
    "less",
    "less/auth",
    "less/posts/../../dashboard",
    "vim/private",
    "less/posts/a/b",
    "less/https://example.org",
  ]) {
    expect(parseTerminalPath(path, new URLSearchParams())).toEqual(
      rootLocation,
    );
  }
  expect(terminalPath(parseTerminalHash("#/bash?cwd=unknown"))).toBe(
    "/terminal/bash",
  );
});

test("file paths resolve independently of directory metadata", () => {
  expect(resolveFile("posts/a")).toEqual({ type: "post", id: "a" });
  expect(resolveFile("thoughts/b")).toEqual({ type: "thought", id: "b" });
  expect(resolveFile("guestbook/c")).toEqual({ type: "guestbook", id: "c" });
  expect(resolveFile("guestbook/new.md")).toEqual({
    type: "local",
    path: "guestbook/new.md",
  });
  expect(resolveFile(".nestrc")).toEqual({ type: "local", path: ".nestrc" });
  expect(resolveFile("likes.log")).toEqual({
    type: "virtual",
    path: "likes.log",
  });
  expect(resolveFile("repository.url")).toEqual({
    type: "virtual",
    path: "repository.url",
  });
  expect(resolveFile("robots.txt")).toEqual({
    type: "public",
    href: "/robots.txt",
  });
  for (const path of [
    "auth",
    "dashboard",
    "terminal",
    "/robots.txt",
    "guestbook/../new.md",
    "other/id",
    "posts/new.md",
    "posts/",
    "posts/a/b",
    `thoughts/${"x".repeat(129)}`,
  ]) {
    expect(resolveFile(path)).toBeUndefined();
  }
});
