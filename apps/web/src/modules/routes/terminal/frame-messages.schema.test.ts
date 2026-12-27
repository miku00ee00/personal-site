import { expect, test } from "vitest";

import { deskMessage, terminalMessage } from "./frame-messages.schema";

test("only canonical program URLs cross the frame boundary", () => {
  const navigate = (hash: string) =>
    terminalMessage.safeParse({
      type: "terminal:navigate",
      hash,
    }).success;
  for (const hash of [
    "",
    "#/vim/guestbook/new.md?zoom=1",
    "#/less/README.md",
    "#/tree?open=posts",
    "#/bash?cwd=posts",
    "#/auth",
  ]) {
    expect(navigate(hash)).toBe(true);
  }
  for (const hash of [
    "/dashboard",
    "https://example.org",
    "#/posts/../secret",
    "#/terminal/",
    "#/README.md",
    "#/less/README.md?draft=private",
  ]) {
    expect(navigate(hash)).toBe(false);
  }
});

test("frame messages validate direction and command arguments", () => {
  const state = {
    type: "desk:state",
    hash: "#/less/likes.log",
    enlarged: false,
    player: { title: "Song", active: true, error: false },
  };
  expect(deskMessage.safeParse(state).success).toBe(true);
  expect(terminalMessage.safeParse(state).success).toBe(false);
  expect(deskMessage.safeParse({ type: "terminal:ready" }).success).toBe(false);
  const shutdown = { type: "terminal:shutdown" };
  expect(terminalMessage.safeParse(shutdown).success).toBe(true);
  expect(deskMessage.safeParse(shutdown).success).toBe(false);
  const win = { type: "terminal:bird-won" };
  expect(terminalMessage.safeParse(win).success).toBe(true);
  expect(deskMessage.safeParse(win).success).toBe(false);
  expect(
    terminalMessage.safeParse({ type: "terminal:lamp", on: "false" }).success,
  ).toBe(false);
  expect(
    terminalMessage.safeParse({ type: "terminal:music", playing: false })
      .success,
  ).toBe(true);
});
