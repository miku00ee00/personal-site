import { expect, test } from "bun:test";

import { createDirectory } from "#terminal/helpers/files.helper";

import { visibleTree } from "./rows.helper";

const { files } = createDirectory({
  posts: [{ id: "post", title: "Post" }],
  thoughts: [],
  guestbook: ["one", "two", "three"].map((id) => ({
    id,
    name: id,
    date: "2026-01-01",
  })),
  stats: { likes: 0, visits: 0 },
});

test("navigation includes only visible files and skips empty placeholders", () => {
  const closed = visibleTree(files, [], 1);
  const opened = visibleTree(files, ["posts", "thoughts"], 1);
  expect(closed.keys).not.toContain("posts/post");
  expect(opened.keys.slice(0, 6)).toEqual([
    "/",
    "README.md",
    "posts",
    "posts/post",
    "thoughts",
    "guestbook",
  ]);
  expect(opened.keys).not.toContain("guestbook/new.md");
  expect(opened.keys.slice(-2)).toEqual([".env", ".nestrc"]);
});

test("the next page starts at the first unseen note and leaves Bash's directory intact", () => {
  const page = (limit: number) => visibleTree(files, ["guestbook"], limit);
  const first = page(1);
  const more = first.keys.indexOf("more");
  expect(first.keys.slice(more - 2, more + 2)).toEqual([
    "guestbook/new.md",
    "guestbook/one",
    "more",
    "likes.log",
  ]);
  expect(first.rows.find(({ file }) => file.key === "guestbook")).toMatchObject(
    { count: 3, nextNote: "guestbook/two" },
  );
  expect(page(2).keys[more]).toBe("guestbook/two");
  expect(page(3).keys).not.toContain("more");
  const notes = files.find((file) => file.key === "guestbook");
  expect(notes?.kind === "directory" && notes.children.length).toBe(4);
});
