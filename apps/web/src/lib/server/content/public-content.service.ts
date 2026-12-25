import "server-only";
import { desc, eq } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { cache } from "react";
import { z } from "zod";

import { CACHE_TAGS } from "../cache/cache-tags.const";
import { db } from "../db/db.instance";
import { publishedPosts, publishedThoughts } from "../db/db.view";

const { id, title, published_at, excerpt } = publishedPosts;

const postMetadata = { id, title, published_at, excerpt };
const postFields = {
  rss: postMetadata,
  sitemap: { id },
  terminal: { id, title },
};

/** @deprecated Select the fields needed by the caller from posts with status "show". */
export const listPublicPosts = async <View extends keyof typeof postFields>(
  view: View,
) => {
  "use cache";
  cacheTag(CACHE_TAGS.posts);
  return db
    .select(postFields[view])
    .from(publishedPosts)
    .orderBy(desc(published_at), id);
};

export const listPublicThoughts = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.thoughts);
  const { id, published_at, content } = publishedThoughts;
  return db
    .select({ id, published_at, document: content })
    .from(publishedThoughts)
    .orderBy(desc(published_at), id);
};

const readCachedPublicPost = async (id: string) => {
  "use cache";
  cacheTag(CACHE_TAGS.post(id));
  const rows = await db
    .select({ ...postMetadata, content: publishedPosts.content })
    .from(publishedPosts)
    .where(eq(publishedPosts.id, id));
  return rows.at(0) ?? null;
};

/** @deprecated Query posts by ID and status "show" at the call site. */
export const readPublicPost = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return null;
  return readCachedPublicPost(id.toLowerCase());
});
