import { expect, test } from "bun:test";

import { emptyGuestbookDraft } from "#lib/shared/desk/desk.schema";

import { draftText, parseDraft } from "./draft.helper";

test("local draft files preserve multiline notes and incomplete drafts", () => {
  for (const draft of [
    emptyGuestbookDraft,
    {
      ...emptyGuestbookDraft,
      name: "小鸟",
      email: "incomplete@",
      message: "Hello!\n---\nMore",
    },
  ]) {
    expect(parseDraft(draftText(draft))).toEqual({ draft });
  }
  expect(parseDraft("hello")).toEqual({
    draft: { ...emptyGuestbookDraft, message: "hello" },
  });
});
test("invalid headers or oversized messages never replace a draft", () => {
  for (const text of ["---\nname: A", "---\nfoo: B\n---", "a".repeat(501)]) {
    expect(parseDraft(text).error).toBeTruthy();
  }
});
