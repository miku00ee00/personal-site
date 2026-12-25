import type { GuestbookEntry } from "#lib/shared/desk/desk.schema";
import { ROUTES } from "#lib/shared/routes/routes.const";
import { paths, publicFiles } from "#lib/shared/terminal/location.helper";

type Entry = Readonly<{ id: string; title: string }>;
type Note = Pick<GuestbookEntry, "id" | "date" | "name">;
export type Directory = Readonly<{
  files: readonly FileNode[];
  stats: Readonly<{ likes: number; visits: number }>;
}>;
type BaseNode = Readonly<{
  key: string;
  name: string;
  href?: string;
  count?: number;
}>;
export type TextFile = BaseNode &
  Readonly<{
    kind: "text";
    body: string;
    write?: (text: string) => string | undefined;
  }>;
export type PublicFile = BaseNode &
  Readonly<{ kind: "public"; href: (typeof publicFiles)[number] }>;
export type LocalFile = BaseNode &
  Readonly<{
    kind: "local";
    key: typeof paths.preferences | typeof paths.newNote;
  }>;
export type VirtualFile = BaseNode &
  Readonly<{
    kind: "virtual";
    key: typeof paths.readme | typeof paths.env;
  }>;
export type OpenFile = TextFile | PublicFile | LocalFile;
export type ReadableFile =
  | OpenFile
  | VirtualFile
  | (BaseNode & Readonly<{ kind: "document"; id: string }>);
export type FileNode =
  | ReadableFile
  | (BaseNode & Readonly<{ kind: "directory"; children: readonly FileNode[] }>)
  | (BaseNode & Readonly<{ kind: "link" | "auth"; href: string }>);

export const isReadable = (file: FileNode): file is ReadableFile =>
  file.kind !== "directory" && file.kind !== "auth" && file.kind !== "link";

export const textFile = (key: string, body: string, name = key): TextFile => ({
  kind: "text",
  key,
  name,
  body,
});

export const noteFile = (entry: Note) => {
  const author = entry.name.trim().replace(/[/\\\s]+/gu, "-") || "anonymous";
  return {
    kind: "document" as const,
    id: entry.id,
    key: `guestbook/${entry.id}`,
    name: `${entry.date.slice(0, 10)}-${author}.md`,
  };
};

export const likesFile = (likes: number): TextFile => ({
  ...textFile(
    paths.likes,
    `${likes.toLocaleString("en-US")} likes\n\nThanks for the love!`,
  ),
  count: likes,
});
export const visitsFile = (visits: number): TextFile => ({
  ...textFile(paths.views, `${visits.toLocaleString("en-US")} site visits`),
  count: visits,
});

export const localFile = (key: LocalFile["key"]): LocalFile => ({
  kind: "local",
  key,
  name: key === paths.newNote ? "new.md" : key,
});

export const createDirectory = ({
  posts,
  thoughts,
  guestbook,
  stats,
}: Readonly<{
  posts: readonly Entry[];
  thoughts: readonly Entry[];
  guestbook: readonly Note[];
  stats: Directory["stats"];
}>): Directory => ({
  stats,
  files: [
    { kind: "virtual", key: paths.readme, name: paths.readme },
    {
      kind: "directory",
      key: "posts",
      name: "posts/",
      href: ROUTES.POSTS,
      children: posts.map(({ id, title }) => ({
        kind: "document",
        key: `posts/${id}`,
        name: title || "Untitled",
        href: ROUTES.POST(id),
        id,
      })),
    },
    {
      kind: "directory",
      key: "thoughts",
      name: "thoughts/",
      href: ROUTES.THOUGHTS,
      children: thoughts.map(({ id, title }) => ({
        kind: "document",
        key: `thoughts/${id}`,
        name: title,
        id,
      })),
    },
    {
      kind: "directory",
      key: "guestbook",
      name: "guestbook/",
      count: guestbook.length,
      children: [localFile(paths.newNote), ...guestbook.map(noteFile)],
    },
    likesFile(stats.likes),
    visitsFile(stats.visits),
    { kind: "link", key: "terminal", name: "terminal", href: ROUTES.TERMINAL },
    { kind: "auth", key: paths.auth, name: paths.auth, href: ROUTES.AUTH },
    {
      kind: "link",
      key: "dashboard",
      name: "dashboard",
      href: ROUTES.DASHBOARD_ROOT,
    },
    ...publicFiles.map((href) => ({
      kind: "public" as const,
      key: href.slice(1),
      name: href.slice(1),
      href,
    })),
    helpFile,
    { kind: "virtual", key: paths.env, name: paths.env },
    localFile(paths.preferences),
  ],
});

export const filesFor = (
  directory: Directory,
  counters: Directory["stats"],
  limit?: number,
) =>
  directory.files.map((file): FileNode => {
    if (file.key === paths.likes) return likesFile(counters.likes);
    if (file.key === paths.views) return visitsFile(counters.visits);
    if (
      limit !== undefined &&
      file.kind === "directory" &&
      file.key === "guestbook"
    ) {
      // The local draft precedes the published notes.
      return { ...file, children: file.children.slice(0, limit + 1) };
    }
    return file;
  });

export const helpFile: TextFile = {
  kind: "text",
  key: paths.help,
  name: paths.help,
  body: [
    "TREE",
    "↑ ↓ or j k   Move     g G       First / last",
    "← → or h l   Fold / expand     Enter   Open",
    ":            Shell    ?         Help",
    "Esc          Go back",
    "",
    "SHELL",
    "Tab          Complete a command, argument or path",
    "Tab Tab      List matching choices",
    "↑ ↓          History    Ctrl+C    Cancel",
    "Ctrl+A/E     Start/end  Ctrl+U    Erase to start",
    "Ctrl+L       Clear      Esc       Return to tree",
    "help         List commands      man <command>   Usage",
    "login        Sign in    login --passkey    Use a passkey",
    "logout       Sign out",
    "",
    "LESS",
    "j k   Scroll    Space b   Page down / up",
    "g G   Top / end    /   Find    n N   Next / previous",
    "q     Close",
    "",
    "SETTINGS",
    "cat .env              View public NestOS settings",
    "vim .nestrc           Edit local preferences",
    "",
    "VIM",
    "Edit or i   Insert       Done or Esc   Normal",
    "h j k l   Move     /   Search    u   Undo",
    "dd   Cut line      yy  Copy line    p   Paste",
    "Save or :w   Save locally   Exit or :q   Close",
    ":wq   Save and close   :q!   Discard unsaved changes",
    "",
    "GUESTBOOK",
    "vim guestbook/new.md   Edit a local draft",
    "guestbook publish      Review and confirm before publishing",
  ].join("\n"),
};

export const branchPrefix = (indent: string, last: boolean) => ({
  line: `${indent}${last ? "└── " : "├── "}`,
  child: `${indent}${last ? "    " : "│   "}`,
});

export const fileCount = (
  items: readonly FileNode[],
  expanded: readonly string[],
) => {
  let directories = 0;
  let files = 0;
  const count = (entries: readonly FileNode[]) => {
    for (const entry of entries) {
      if (entry.kind === "directory") {
        directories++;
        if (expanded.includes(entry.key)) count(entry.children);
      } else if (entry.key !== paths.newNote) files++;
    }
  };
  count(items);
  return `${directories} ${directories === 1 ? "directory" : "directories"}, ${files} ${files === 1 ? "file" : "files"}`;
};
