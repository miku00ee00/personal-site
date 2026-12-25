"use server";
import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";

import {
  statusChangeSchema,
  type StatusChange,
} from "#lib/shared/content/content.schema";
import {
  postSaveSchema,
  type PostInput,
} from "#lib/shared/content/post.schema";

import { withAuth } from "../auth/session.service";
import { CACHE_TAGS } from "../cache/cache-tags.const";
import { db } from "../db/db.instance";
import { posts } from "../db/db.table";

export const queryPost = withAuth(async (key: string) => {
  const { id, content, status, published_at } = posts;
  const rows = await db
    .select({ id, content, status, published_at })
    .from(posts)
    .where(eq(id, z.uuid().parse(key)));
  return rows.at(0);
});

export const savePost = withAuth(async (input: PostInput) => {
  const parsed = postSaveSchema.safeParse(input);
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Check your post." };
  const { id: key, ...values } = parsed.data;
  const rows = key
    ? await db
        .update(posts)
        .set(values)
        .where(eq(posts.id, key))
        .returning({ id: posts.id })
    : await db.insert(posts).values(values).returning({ id: posts.id });
  const id = rows.at(0)?.id;
  if (id) {
    updateTag(CACHE_TAGS.posts);
    updateTag(CACHE_TAGS.post(id));
  }
  return { id };
});

export const deletePost = withAuth(async (key: string) => {
  const id = z.uuid().parse(key);
  await db.delete(posts).where(eq(posts.id, id));
  updateTag(CACHE_TAGS.posts);
  updateTag(CACHE_TAGS.post(id));
});

export const setPostStatus = withAuth(async (input: StatusChange) => {
  const { id, status } = statusChangeSchema.parse(input);
  const rows = await db
    .update(posts)
    .set({ status })
    .where(eq(posts.id, id))
    .returning({ id: posts.id });
  updateTag(CACHE_TAGS.posts);
  updateTag(CACHE_TAGS.post(id));
  return rows.length > 0;
});
