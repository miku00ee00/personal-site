import { expect, test } from "bun:test";

import { ROUTES } from "#lib/shared/routes/routes.const";
import { parseTerminalHash, paths } from "#lib/shared/terminal/location.helper";

import { filesFor, isReadable, textFile, type Directory } from "./files.helper";

const data: Directory = {
  admin: false,
  siteTitle: "Example",
  author: "",
  introduction: "",
  stats: { posts: 1, thoughts: 0, guestbook: 0, likes: 0, visits: 0 },
  posts: [{ id: "first", title: "随笔" }],
  thoughts: [],
  guestbook: { entries: [], total: 0 },
};
const files = filesFor(
  data,
  data.guestbook,
  0,
  textFile(paths.newNote, "", "new.md"),
);

test("directory preserves document IDs, authored titles and empty folders", () => {
  expect(files.find((file) => file.key === "posts")).toMatchObject({
    children: [
      {
        id: "first",
        key: "posts/first",
        name: "随笔",
        href: ROUTES.POST("first"),
      },
    ],
  });
  expect(files.find((file) => file.key === "thoughts")).toMatchObject({
    kind: "directory",
    children: [],
  });
});

test("public files are bookmarkable and site links stay out of the reader", () => {
  const readable = files
    .filter(isReadable)
    .map((file) => file.href)
    .filter(Boolean);
  const expected = [
    ROUTES.RSS,
    ROUTES.SITEMAP,
    ROUTES.LLMS,
    ROUTES.ROBOTS,
    ROUTES.FAVICON,
  ];
  expect(readable).toEqual(expected);
  for (const href of expected) {
    expect(parseTerminalHash(`#${href}`).file).toBe(href.slice(1));
  }
  expect(files.find((file) => file.href === ROUTES.AUTH)?.kind).toBe("auth");
  expect(files.find((file) => file.href === ROUTES.DASHBOARD_ROOT)?.kind).toBe(
    "link",
  );
});
