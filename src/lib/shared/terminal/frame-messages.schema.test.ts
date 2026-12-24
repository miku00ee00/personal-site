import { expect, test } from "bun:test";

import { deskMessage, terminalMessage } from "./frame-messages.schema";

test("only canonical program URLs cross the frame boundary", () => {
  const navigate = (hash: string) =>
    terminalMessage.safeParse({
      type: "terminal:navigate",
      hash,
    }).success;
  for (const hash of [
    "",
    "#/vim?file=guestbook/new.md&zoom=1",
    "#/less?file=README.md",
    "#/tree?open=posts",
    "#/shell?cwd=posts",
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
    "#/less?file=README.md&draft=private",
  ]) {
    expect(navigate(hash)).toBe(false);
  }
});

test("frame messages validate direction and command arguments", () => {
  const state = {
    type: "desk:state",
    hash: "#/less?file=likes.log",
    enlarged: false,
    player: { title: "Song", active: true, error: false },
  };
  expect(deskMessage.safeParse(state).success).toBe(true);
  expect(terminalMessage.safeParse(state).success).toBe(false);
  expect(deskMessage.safeParse({ type: "terminal:ready" }).success).toBe(false);
  expect(
    terminalMessage.safeParse({ type: "terminal:lamp", on: "false" }).success,
  ).toBe(false);
  expect(
    terminalMessage.safeParse({ type: "terminal:music", playing: false })
      .success,
  ).toBe(true);
});
