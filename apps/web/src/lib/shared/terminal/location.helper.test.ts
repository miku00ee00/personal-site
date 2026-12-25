import { expect, test } from "bun:test";

import {
  parseTerminalHash,
  parseTerminalPath,
  rootLocation,
  terminalHash,
  terminalPath,
} from "./location.helper";

test.each([
  ["#/shell?cwd=posts", "/bash?cwd=posts"],
  ["#/posts", "/tree?open=posts"],
  ["#/posts/post_1", "/less/posts/post_1"],
  ["#/less?file=thoughts%2Fentry-1", "/less/thoughts/entry-1"],
  ["#/README.md", "/less/README.md"],
  ["#/guestbook/new.md", "/vim/guestbook/new.md"],
  ["#/vim?file=.nestrc", "/vim/.nestrc"],
  ["#/vim", "/vim"],
  ["#/auth", "/auth"],
])("legacy bookmark %s round-trips through program paths", (hash, path) => {
  const target = parseTerminalHash(hash);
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
