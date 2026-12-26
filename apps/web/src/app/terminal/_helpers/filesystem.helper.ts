import type { GuestbookEntry } from "#modules/config";
import { ROUTES } from "#modules/routes/routes.const";
import {
  paths,
  publicFiles,
  rootLocation,
  terminalPath,
} from "#modules/routes/terminal/location.helper";

import type { Entry, FileEntry, LinkEntry } from "./filesystem.type";

type Article = Readonly<{ id: string; title: string }>;
type Note = Pick<GuestbookEntry, "id" | "name" | "date">;

const file = (
  key: string,
  {
    name = key,
    program = "less",
    ...options
  }: {
    name?: string;
    program?: "less" | "vim";
    siteHref?: string;
  } = {},
): FileEntry => ({
  kind: "file",
  key,
  name,
  href: terminalPath({ ...rootLocation, program, file: key }),
  ...options,
});

const link = (key: string, siteHref: string): LinkEntry => ({
  kind: "link",
  key,
  name: key,
  siteHref,
});

export const noteKey = (id: string) => `guestbook/${id}`;

export const noteName = ({ name, date }: Note) => {
  const author = name.trim().replace(/[/\\\s]+/gu, "-") || "anonymous";
  return `${date.slice(0, 10)}-${author}.md`;
};

export const createDirectory = ({
  posts,
  thoughts,
  guestbook,
}: Readonly<{
  posts: readonly Article[];
  thoughts: readonly Article[];
  guestbook: readonly Note[];
}>): readonly Entry[] => [
  file(paths.readme),
  file(paths.repository),
  {
    kind: "directory",
    key: "posts",
    name: "posts",
    siteHref: ROUTES.POSTS,
    children: posts.map(({ id, title }) =>
      file(`posts/${id}`, {
        name: title || "Untitled",
        siteHref: ROUTES.POST(id),
      }),
    ),
  },
  {
    kind: "directory",
    key: "thoughts",
    name: "thoughts",
    siteHref: ROUTES.THOUGHTS,
    children: thoughts.map(({ id, title }) =>
      file(`thoughts/${id}`, { name: title }),
    ),
  },
  {
    kind: "directory",
    key: "guestbook",
    name: "guestbook",
    children: [
      file(paths.newNote, { name: "new.md", program: "vim" }),
      ...guestbook.map((note) =>
        file(noteKey(note.id), { name: noteName(note) }),
      ),
    ],
  },
  file(paths.likes),
  file(paths.views),
  link("terminal", ROUTES.TERMINAL),
  { kind: "program", key: "snake", name: "snake" },
  link(paths.auth, ROUTES.AUTH),
  link("dashboard", ROUTES.DASHBOARD_ROOT),
  ...publicFiles.map((siteHref) => file(siteHref.slice(1), { siteHref })),
  file(paths.help),
  file(paths.env),
  file(paths.preferences, { program: "vim" }),
];
