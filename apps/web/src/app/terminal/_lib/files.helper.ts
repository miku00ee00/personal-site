import type { MarkdownBlock } from "#lib/server/content/terminal-markdown.helper";
import type { getTerminalDirectory } from "#lib/server/desk/terminal-directory.service";
import type { GuestbookEntry } from "#lib/shared/desk/desk.schema";
import { ROUTES } from "#lib/shared/routes/routes.const";
import { paths, publicFiles } from "#lib/shared/terminal/location.helper";

export type Directory = Awaited<ReturnType<typeof getTerminalDirectory>>;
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
    note?: GuestbookEntry;
  }>;
export type ReadableFile =
  | TextFile
  | (BaseNode &
      Readonly<{
        kind: "document";
        read: () => Promise<MarkdownBlock[] | null>;
        id: string;
      }>)
  | (BaseNode &
      Readonly<{ kind: "public"; href: (typeof publicFiles)[number] }>);
export type FileNode =
  | ReadableFile
  | (BaseNode & Readonly<{ kind: "directory"; children: readonly FileNode[] }>)
  | (BaseNode & Readonly<{ kind: "link" | "auth"; href: string }>);

export const isReadable = (file: FileNode): file is ReadableFile =>
  file.kind === "text" || file.kind === "document" || file.kind === "public";

export const textFile = (key: string, body: string, name = key): TextFile => ({
  kind: "text",
  key,
  name,
  body,
});

export const noteFile = (entry: GuestbookEntry): TextFile => {
  const author = entry.name.trim().replace(/[/\\\s]+/gu, "-") || "anonymous";
  return {
    kind: "text",
    key: `guestbook/${entry.id}`,
    name: `${entry.date.slice(0, 10)}-${author}.md`,
    body: entry.message,
    note: entry,
  };
};

export const filesFor = (
  { posts, thoughts, introduction, stats }: Directory,
  book: Directory["guestbook"],
  likes: number,
  draft: TextFile,
): FileNode[] => [
  textFile(paths.readme, introduction),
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
      read: async () =>
        (await import("#lib/server/actions/visitor.actions")).queryTerminalPost(
          id,
        ),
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
      read: async () =>
        (
          await import("#lib/server/actions/visitor.actions")
        ).queryTerminalThought(id),
      id,
    })),
  },
  {
    kind: "directory",
    key: "guestbook",
    name: "guestbook/",
    count: book.total,
    children: [draft, ...book.entries.map(noteFile)],
  },
  {
    ...textFile(
      paths.likes,
      `${likes.toLocaleString("en-US")} likes\n\nThanks for the love!`,
    ),
    count: likes,
  },
  {
    ...textFile(
      paths.views,
      `${stats.visits.toLocaleString("en-US")} site visits`,
    ),
    count: stats.visits,
  },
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
];

const helpFile: TextFile = {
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
    "HIDDEN FILES",
    "ls -a or tree -aF /   Show dotfiles",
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
