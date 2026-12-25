import { expect, test } from "bun:test";

import { ROUTES } from "#lib/shared/routes/routes.const";
import { parseTerminalHash, paths } from "#lib/shared/terminal/location.helper";

import {
  createDirectory,
  filesFor,
  isReadable,
  type Directory,
} from "./files.helper";

const data = {
  stats: { likes: 0, visits: 0 },
  posts: [{ id: "first", title: "随笔" }],
  thoughts: [],
  guestbook: [],
};
const { files } = createDirectory(data);

test("live log totals override the cached snapshot without changing it", () => {
  const snapshot = createDirectory({
    ...data,
    stats: { likes: 11, visits: 100 },
  });
  const logs = (counters: Directory["stats"] = snapshot.stats) =>
    filesFor(snapshot, counters).filter(
      (file) => file.key === paths.likes || file.key === paths.views,
    );

  expect(logs().map((file) => file.count)).toEqual([11, 100]);
  const [likes, visits] = logs({ likes: 19, visits: 1234 });
  expect(likes).toMatchObject({
    count: 19,
    body: "19 likes\n\nThanks for the love!",
  });
  expect(visits).toMatchObject({ count: 1234, body: "1,234 site visits" });
  expect(snapshot.stats).toEqual({ likes: 11, visits: 100 });
});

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

test("only the tree limits visible notes, and the index contains no bodies", () => {
  const guestbook = [
    { id: "a", name: "A / B", date: "2026-01-03T00:00:00.000Z" },
    { id: "b", name: "", date: "2026-01-02T00:00:00.000Z" },
  ];
  const notes = (limit?: number) =>
    filesFor(createDirectory({ ...data, guestbook }), data.stats, limit).find(
      (file) => file.key === "guestbook",
    );

  const draft = { kind: "local", key: paths.newNote, name: "new.md" } as const;
  const first = {
    kind: "document",
    id: "a",
    key: "guestbook/a",
    name: "2026-01-03-A-B.md",
  } as const;
  expect(notes(1)).toMatchObject({ count: 2, children: [draft, first] });
  const all = notes();
  expect(all?.kind === "directory" && all.children).toEqual([
    draft,
    first,
    {
      kind: "document",
      id: "b",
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
  for (const key of [paths.env, paths.readme]) {
    expect(files.find((file) => file.key === key)).toEqual({
      kind: "virtual",
      name: key,
      key,
    });
  }
});
