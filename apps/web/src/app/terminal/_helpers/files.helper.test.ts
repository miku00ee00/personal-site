import { expect, test } from "bun:test";

import { ROUTES } from "#lib/shared/routes/routes.const";
import { parseTerminalHash, paths } from "#lib/shared/terminal/location.helper";

import {
  createDirectory,
  likesText,
  visitsText,
  isReadable,
} from "./files.helper";

const data = {
  stats: { likes: 0, visits: 0 },
  posts: [{ id: "first", title: "随笔" }],
  thoughts: [],
  guestbook: [],
};
const { files } = createDirectory(data);

test("log content is independent of directory metadata", () => {
  const updated = createDirectory({
    ...data,
    stats: { likes: 19, visits: 1234 },
  });
  expect(updated.files).toEqual(files);
  expect(likesText(updated.stats.likes)).toBe(
    "19 likes\n\nThanks for the love!",
  );
  expect(visitsText(updated.stats.visits)).toBe("1,234 site visits");
});

test("directory preserves document IDs, authored titles and empty folders", () => {
  expect(files.find((file) => file.key === "posts")).toMatchObject({
    children: [
      {
        kind: "document",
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

test("the directory includes the draft and every note without their bodies", () => {
  const guestbook = [
    { id: "a", name: "A / B", date: "2026-01-03T00:00:00.000Z" },
    { id: "b", name: "", date: "2026-01-02T00:00:00.000Z" },
  ];
  const all = createDirectory({ ...data, guestbook }).files.find(
    (file) => file.key === "guestbook",
  );
  const draft = { kind: "local", key: paths.newNote, name: "new.md" } as const;
  const first = {
    kind: "document",
    key: "guestbook/a",
    name: "2026-01-03-A-B.md",
  } as const;
  expect(all?.kind === "directory" && all.children).toEqual([
    draft,
    first,
    {
      kind: "document",
      key: "guestbook/b",
      name: "2026-01-02-anonymous.md",
    },
  ]);
});

test("the directory identifies local and virtual files without loading them", () => {
  expect(files.find(({ key }) => key === paths.preferences)).toEqual({
    kind: "local",
    name: paths.preferences,
    key: paths.preferences,
  });
  for (const key of [
    paths.env,
    paths.readme,
    paths.help,
    paths.likes,
    paths.views,
  ]) {
    expect(files.find((file) => file.key === key)).toEqual({
      kind: "virtual",
      name: key,
      key,
    });
  }
});
