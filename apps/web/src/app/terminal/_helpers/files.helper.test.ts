import { expect, test } from "bun:test";

import { ROUTES } from "#modules/routes/routes.const";
import {
  parseTerminalHash,
  paths,
} from "#modules/routes/terminal/location.helper";

import { likesText, visitsText } from "./files.helper";
import { createDirectory } from "./filesystem.helper";

const data = {
  posts: [{ id: "first", title: "随笔" }],
  thoughts: [],
  guestbook: [],
};
const files = createDirectory(data);

test("snake is a root program with no document or site URL", () => {
  expect(files.filter((node) => node.key === "snake")).toEqual([
    { kind: "program", key: "snake", name: "snake" },
  ]);
  expect(parseTerminalHash("#/less/snake").program).toBe("");
});

test("log content is independent of directory metadata", () => {
  expect(likesText(19)).toBe("19 likes\n\nThanks for the love!");
  expect(visitsText(1234)).toBe("1,234 site visits");
});

test("directory preserves document IDs, authored titles and empty folders", () => {
  expect(files.find((file) => file.key === "posts")).toMatchObject({
    children: [
      {
        kind: "file",
        key: "posts/first",
        name: "随笔",
        href: "/terminal/less/posts/first",
        siteHref: ROUTES.POST("first"),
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
    .filter((entry) => entry.kind === "file")
    .map((file) => file.siteHref)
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
    expect(files.find((entry) => entry.siteHref === href)).toMatchObject({
      href: `/terminal/less${href}`,
    });
    expect(parseTerminalHash(`#/less${href}`).file).toBe(href.slice(1));
  }
  expect(files.find((file) => file.siteHref === ROUTES.AUTH)?.kind).toBe(
    "link",
  );
  expect(
    files.find((file) => file.siteHref === ROUTES.DASHBOARD_ROOT)?.kind,
  ).toBe("link");
});

test("the directory includes the draft and every note without their bodies", () => {
  const guestbook = [
    { id: "a", name: "A / B", date: "2026-01-03T00:00:00.000Z" },
    { id: "b", name: "", date: "2026-01-02T00:00:00.000Z" },
  ];
  const all = createDirectory({ ...data, guestbook }).find(
    (file) => file.key === "guestbook",
  );
  const draft = {
    kind: "file",
    key: paths.newNote,
    name: "new.md",
    href: "/terminal/vim/guestbook/new.md",
  } as const;
  const first = {
    kind: "file",
    key: "guestbook/a",
    href: "/terminal/less/guestbook/a",
    name: "2026-01-03-A-B.md",
  } as const;
  expect(all?.kind === "directory" && all.children).toEqual([
    draft,
    first,
    {
      kind: "file",
      key: "guestbook/b",
      href: "/terminal/less/guestbook/b",
      name: "2026-01-02-anonymous.md",
    },
  ]);
});

test("local and virtual entries carry no content or source metadata", () => {
  expect(files.find(({ key }) => key === paths.preferences)).toEqual({
    kind: "file",
    name: paths.preferences,
    key: paths.preferences,
    href: "/terminal/vim/.nestrc",
  });
  for (const key of [
    paths.env,
    paths.readme,
    paths.repository,
    paths.help,
    paths.likes,
    paths.views,
  ]) {
    expect(files.find((file) => file.key === key)).toEqual({
      kind: "file",
      name: key,
      href: `/terminal/less/${key}`,
      key,
    });
  }
});
