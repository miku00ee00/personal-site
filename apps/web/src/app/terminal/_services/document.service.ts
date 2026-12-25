import "server-only";
import { and, eq } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { z } from "zod";

import { CACHE_TAGS } from "#lib/server/cache/cache-tags.const";
import { terminalMarkdown } from "#lib/server/content/terminal-markdown.helper";
import { db } from "#lib/server/db/db.instance";
import { posts, thoughts } from "#lib/server/db/db.table";
import { readPublicNote } from "#lib/server/desk/guestbook.service";
import { GUESTBOOK } from "#lib/shared/config";
import { documentTitle } from "#lib/shared/content/document.helper";
import { isTerminalFile } from "#lib/shared/terminal/location.helper";

export const thoughtTitle = (
  heading: string,
  excerpt: string,
  published: string,
) =>
  heading ||
  excerpt.trim().split("\n")[0].slice(0, 100) ||
  published.slice(0, 10);

export const queryTerminalDocument = async (path: string) => {
  if (!isTerminalFile(path)) return null;
  const [folder, id] = path.split("/");
  if (folder === "guestbook") return queryDocument(folder, id);
  if (folder !== "posts" && folder !== "thoughts") return null;
  if (!z.uuid().safeParse(id).success) return null;
  return queryDocument(folder, id.toLowerCase());
};

const queryDocument = async (
  folder: "posts" | "thoughts" | "guestbook",
  id: string,
) => {
  "use cache";
  if (folder === "guestbook") {
    cacheTag(CACHE_TAGS.config(GUESTBOOK));
    const note = await readPublicNote(id);
    return note && { kind: "note" as const, note };
  }

  cacheTag(folder === "posts" ? CACHE_TAGS.post(id) : CACHE_TAGS.thoughts);
  const table = folder === "posts" ? posts : thoughts;
  const rows = await db
    .select({
      content: table.content,
      excerpt: table.excerpt,
      published: table.published_at,
    })
    .from(table)
    .where(and(eq(table.id, id), eq(table.status, "show")));
  const row = rows.at(0);
  if (!row) return null;
  const heading = documentTitle(row.content);
  return {
    kind: "markdown" as const,
    title:
      folder === "posts"
        ? heading || "Untitled"
        : thoughtTitle(heading, row.excerpt, row.published),
    blocks: terminalMarkdown(row.content),
  };
};

export const terminalText = (
  document: NonNullable<Awaited<ReturnType<typeof queryTerminalDocument>>>,
) =>
  document.kind === "note"
    ? document.note.message
    : document.blocks.map((block) => block.text).join("\n");
