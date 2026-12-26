import "server-only";
import { and, eq } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { z } from "zod";

import { db } from "#db/db.instance";
import { posts, thoughts } from "#db/db.table";
import { CACHE_TAGS } from "#modules/cache";
import { GUESTBOOK } from "#modules/config";
import { queryConfig } from "#modules/config/config.service";
import { documentTitle } from "#modules/content/document.helper";
import type { DocumentResource } from "#modules/routes/terminal/location.helper";
import { terminalMarkdown } from "#terminal/helpers/markdown.helper";

export const thoughtTitle = (
  heading: string,
  excerpt: string,
  published: string,
) =>
  heading ||
  excerpt.trim().split("\n")[0].slice(0, 100) ||
  published.slice(0, 10);

export const queryTerminalDocument = async ({ type, id }: DocumentResource) => {
  if (type === "guestbook") {
    const entries = await queryConfig(GUESTBOOK);
    const note = entries.find((entry) => entry.id === id);
    return note ? { kind: "note" as const, note } : null;
  }
  if (!z.uuid().safeParse(id).success) return null;
  return queryDocument(type, id.toLowerCase());
};

const queryDocument = async (type: "post" | "thought", id: string) => {
  "use cache";
  cacheTag(type === "post" ? CACHE_TAGS.post(id) : CACHE_TAGS.thoughts);
  const table = type === "post" ? posts : thoughts;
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
      type === "post"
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
