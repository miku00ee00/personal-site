import "server-only";
import { and, desc, eq, gt, lt, or } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";
import { z } from "zod";

import { contentRecordSchema } from "#lib/shared/content/content.schema";
import { documentText } from "#lib/shared/content/document.helper";

import { db } from "../db/db.instance";
import { publishedPosts, publishedThoughts } from "../db/db.view";
import { contentListTag, publicPostTag } from "./content-cache.helper";

const countCharacters = (body: string) =>
  Array.from(body.replace(/\s/gu, "")).length;
const summarizePost = (row: typeof publishedPosts.$inferSelect) => {
  const { id, published_at, title, content } = contentRecordSchema.parse(row);
  const body = documentText(content);
  return {
    id,
    published_at,
    title,
    characterCount: countCharacters(body),
    excerpt: Array.from(body).slice(0, 200).join(""),
  };
};

export const listPublicPosts = async () => {
  "use cache";
  cacheLife("hours");
  cacheTag(contentListTag("posts"));
  const summaries: ReturnType<typeof summarizePost>[] = [];
  const pageSize = 100;
  const { published_at, id } = publishedPosts;
  let cursor: { published_at: string; id: string } | undefined;
  // Bound memory while deriving summaries from the original documents.
  for (;;) {
    const rows = await db
      .select()
      .from(publishedPosts)
      .where(
        cursor &&
          or(
            lt(published_at, cursor.published_at),
            and(eq(published_at, cursor.published_at), gt(id, cursor.id)),
          ),
      )
      .orderBy(desc(published_at), id)
      .limit(pageSize);
    summaries.push(...rows.map(summarizePost));
    if (rows.length < pageSize) return summaries;
    cursor = rows.at(-1);
  }
};
export const listPublicThoughts = async () => {
  "use cache";
  cacheLife("hours");
  cacheTag(contentListTag("thoughts"));
  const rows = await db
    .select()
    .from(publishedThoughts)
    .orderBy(desc(publishedThoughts.published_at), publishedThoughts.id);
  return rows.map((row) => {
    const { id, published_at, content } = contentRecordSchema.parse(row);
    return {
      id,
      published_at,
      document: content,
      characterCount: countCharacters(documentText(content)),
    };
  });
};
const readCachedPublicPost = async (id: string) => {
  "use cache";
  cacheLife("hours");
  cacheTag(publicPostTag(id));
  const row = (
    await db.select().from(publishedPosts).where(eq(publishedPosts.id, id))
  ).at(0);
  return row ? contentRecordSchema.parse(row) : null;
};
export const readPublicPost = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return null;
  return readCachedPublicPost(id.toLowerCase());
});
