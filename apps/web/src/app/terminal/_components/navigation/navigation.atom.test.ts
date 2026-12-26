import { expect, test } from "bun:test";

import { createStore } from "jotai/vanilla";

import {
  parseTerminalHash,
  rootLocation,
  terminalPath,
} from "#modules/routes/terminal/location.helper";

import {
  originAtom,
  rememberLocationAtom,
  returnLocation,
} from "./navigation.atom";

test("opening another program preserves the launcher's directory and the tree", () => {
  const store = createStore();
  const close = (file = "") =>
    terminalPath(returnLocation(store.get(originAtom), file));
  store.set(
    rememberLocationAtom,
    parseTerminalHash("#/tree?open=posts,guestbook"),
  );
  expect(close("posts/first")).toBe("/terminal/tree?open=posts,guestbook");
  store.set(rememberLocationAtom, parseTerminalHash("#/bash?cwd=thoughts"));
  expect(close("posts/first")).toBe("/terminal/bash?cwd=thoughts");
  expect(close()).toBe("/terminal/bash?cwd=thoughts");
  expect(store.get(originAtom).expanded).toEqual(["posts", "guestbook"]);
  store.set(rememberLocationAtom, parseTerminalHash("#/tree"));
  expect(close("posts/first")).toBe("/terminal/tree");
  expect(store.get(originAtom).cwd).toBe("thoughts");
});

test("auth returns to the launcher and keeps the terminal embedded on the desk", () => {
  const store = createStore();
  const resume = () => returnLocation(store.get(originAtom));
  expect(terminalPath(resume())).toBe("/terminal/tree");
  store.set(
    rememberLocationAtom,
    parseTerminalHash("#/tree?open=posts,thoughts"),
  );
  expect(terminalPath(resume(), true)).toBe(
    "/terminal/tree?open=posts,thoughts&embed=1",
  );
  store.set(rememberLocationAtom, parseTerminalHash("#/bash?cwd=posts"));
  expect(terminalPath(resume(), true)).toBe("/terminal/bash?cwd=posts&embed=1");
});

test("separate terminals and reboots have no previous launcher", () => {
  const session = createStore();
  session.set(rememberLocationAtom, parseTerminalHash("#/bash?cwd=posts"));
  const other = createStore();
  expect(
    terminalPath(returnLocation(other.get(originAtom), "guestbook/new.md")),
  ).toBe("/terminal/tree?open=guestbook");
  session.set(rememberLocationAtom, rootLocation);
  expect(
    terminalPath(returnLocation(session.get(originAtom), "README.md")),
  ).toBe("/terminal/tree");
});
