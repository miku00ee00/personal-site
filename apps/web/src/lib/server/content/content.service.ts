import "server-only";
import { desc, eq } from "drizzle-orm";

import type {
  ContentKind,
  ContentSave,
  Status,
} from "#lib/shared/content/content.schema";
import type { PostSave } from "#lib/shared/content/post.schema";

import { requireAdmin } from "../auth/session.service";
import { db } from "../db/db.instance";
import { posts, thoughts } from "../db/db.table";

const tables = { posts, thoughts };
const pageSize = 30;

export const listManagedPosts = async (page = 0) => {
  await requireAdmin();
  const { id, title, status, published_at } = posts;
  const rows = await db
    .select({ id, title, status, published_at })
    .from(posts)
    .orderBy(desc(published_at), id)
    .offset(page * pageSize)
    .limit(pageSize + 1);
  return {
    items: rows.slice(0, pageSize),
    hasMore: rows.length > pageSize,
  };
};

export const listManagedThoughts = async (page = 0) => {
  await requireAdmin();
  const { id, content, status, published_at } = thoughts;
  const rows = await db
    .select({ id, content, status, published_at })
    .from(thoughts)
    .orderBy(desc(published_at), id)
    .offset(page * pageSize)
    .limit(pageSize + 1);
  return {
    items: rows.slice(0, pageSize),
    hasMore: rows.length > pageSize,
  };
};

export const readContent = async (kind: ContentKind, id: string) => {
  await requireAdmin();
  const table = tables[kind];
  const rows = await db
    .select({
      id: table.id,
      content: table.content,
      status: table.status,
      published_at: table.published_at,
    })
    .from(table)
    .where(eq(table.id, id));
  return rows.at(0);
};

export const writePost = async ({ id, ...values }: PostSave) => {
  const rows = id
    ? await db
        .update(posts)
        .set(values)
        .where(eq(posts.id, id))
        .returning({ id: posts.id })
    : await db.insert(posts).values(values).returning({ id: posts.id });
  return rows.at(0)?.id;
};

export const writeThought = async ({ id, ...values }: ContentSave) => {
  const rows = id
    ? await db
        .update(thoughts)
        .set(values)
        .where(eq(thoughts.id, id))
        .returning({ id: thoughts.id })
    : await db.insert(thoughts).values(values).returning({ id: thoughts.id });
  return rows.at(0)?.id;
};

export const removeContent = async (kind: ContentKind, id: string) => {
  const table = tables[kind];
  await db.delete(table).where(eq(table.id, id));
};

export const changeContentStatus = async (
  kind: ContentKind,
  id: string,
  status: Status,
) => {
  const table = tables[kind];
  const rows = await db
    .update(table)
    .set({ status })
    .where(eq(table.id, id))
    .returning({ id: table.id });
  return rows.length > 0;
};
