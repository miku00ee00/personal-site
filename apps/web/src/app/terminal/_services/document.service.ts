import { and, eq } from "drizzle-orm";
import "server-only";
import * as Effect from "effect/Effect";

import { posts, thoughts } from "#db/db.table";
import { Database } from "#modules/app.layer";
import { documentTitle } from "#modules/content/document.helper";
import type { DocumentResource } from "#modules/routes/terminal/location.helper";
import {
  type MarkdownBlock,
  terminalMarkdown,
} from "#terminal/helpers/markdown.helper";

export const thoughtTitle = (
  heading: string,
  excerpt: string,
  published: string,
) =>
  heading ||
  excerpt.trim().split("\n")[0].slice(0, 100) ||
  published.slice(0, 10);

export const queryTerminalDocument = Effect.fn(function* ({
  type,
  id,
}: DocumentResource) {
  const table = type === "post" ? posts : thoughts;
  const db = yield* Database;
  const rows = yield* db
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
});

export const terminalText = (blocks: readonly MarkdownBlock[]) =>
  blocks.map((block) => block.text).join("\n");
