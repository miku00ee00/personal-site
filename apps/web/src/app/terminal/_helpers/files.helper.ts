import type { GuestbookEntry } from "#lib/shared/desk/desk.schema";
import { ROUTES } from "#lib/shared/routes/routes.const";
import { paths, publicFiles } from "#lib/shared/terminal/location.helper";

type Entry = Readonly<{ id: string; title: string }>;
type Note = Pick<GuestbookEntry, "id" | "date" | "name">;
export type Directory = Readonly<{
  files: readonly FileNode[];
  stats: Readonly<{ likes: number; visits: number }>;
}>;
export type FileNode = Readonly<
  {
    key: string;
    name: string;
    href?: string;
  } & (
    | { kind: "directory"; children: readonly FileNode[] }
    | { kind: "link" | "auth"; href: string }
    | { kind: "document" }
    | { kind: "public"; href: (typeof publicFiles)[number] }
    | { kind: "local"; key: typeof paths.preferences | typeof paths.newNote }
    | {
        kind: "virtual";
        key:
          | typeof paths.readme
          | typeof paths.env
          | typeof paths.help
          | typeof paths.likes
          | typeof paths.views;
      }
  )
>;

export type LocalFile = Extract<FileNode, { kind: "local" }>;
export type TextFile = Readonly<{
  kind: "text";
  key: string;
  name: string;
  body: string;
  write?: (text: string) => string | undefined;
}>;
export type FileContent = TextFile | LocalFile;

export type ReadableFile = Exclude<
  FileNode,
  { kind: "directory" | "auth" | "link" }
>;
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
    key: `guestbook/${entry.id}`,
    name: `${entry.date.slice(0, 10)}-${author}.md`,
  };
};

export const likesText = (likes: number) =>
  `${likes.toLocaleString("en-US")} likes\n\nThanks for the love!`;
export const visitsText = (visits: number) =>
  `${visits.toLocaleString("en-US")} site visits`;

const virtualFile = (key: Extract<FileNode, { kind: "virtual" }>["key"]) => ({
  kind: "virtual" as const,
  key,
  name: key,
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
    virtualFile(paths.readme),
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
      })),
    },
    {
      kind: "directory",
      key: "guestbook",
      name: "guestbook/",
      children: [localFile(paths.newNote), ...guestbook.map(noteFile)],
    },
    virtualFile(paths.likes),
    virtualFile(paths.views),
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
    virtualFile(paths.help),
    virtualFile(paths.env),
    localFile(paths.preferences),
  ],
});

export const helpText = [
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
].join("\n");
