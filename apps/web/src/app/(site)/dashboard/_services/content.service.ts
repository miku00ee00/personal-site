import "server-only";
import { eq } from "drizzle-orm";
import * as Effect from "effect/Effect";
import { updateTag } from "next/cache";
import { z } from "zod";

import type { thoughts } from "#db/db.table";
import { posts } from "#db/db.table";
import { Database } from "#modules/app.layer";
import { CACHE_TAGS } from "#modules/cache";
import {
  type ContentInput,
  contentSaveSchema,
  type StatusChange,
  statusChangeSchema,
} from "#modules/content/content.schema";
import { postSaveSchema } from "#modules/content/post.schema";

type Table = typeof posts | typeof thoughts;

const invalidate = (table: Table, id: string) => {
  if (table === posts) {
    updateTag(CACHE_TAGS.posts);
    updateTag(CACHE_TAGS.post(id));
  } else updateTag(CACHE_TAGS.thoughts);
};

export const queryContent = Effect.fn(function* (table: Table, key: string) {
  const { id, content, status, published_at } = table;
  const value = z.uuid().safeParse(key).data;
  if (!value) return;
  const db = yield* Database;
  const rows = yield* db
    .select({ id, content, status, published_at })
    .from(table)
    .where(eq(id, value));
  return rows.at(0);
});

export const saveContent = Effect.fn(function* (
  table: Table,
  input: ContentInput,
) {
  const schema = table === posts ? postSaveSchema : contentSaveSchema;
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Check your document." };
  const { id: key, ...values } = parsed.data;
  const db = yield* Database;
  const rows = key
    ? yield* db
        .update(table)
        .set(values)
        .where(eq(table.id, key))
        .returning({ id: table.id })
    : yield* db.insert(table).values(values).returning({ id: table.id });
  const id = rows.at(0)?.id;
  if (id) invalidate(table, id);
  return { id };
});

export const deleteContent = Effect.fn(function* (table: Table, key: string) {
  const id = yield* Effect.try(() => z.uuid().parse(key));
  const db = yield* Database;
  yield* db.delete(table).where(eq(table.id, id));
  invalidate(table, id);
});

export const setContentStatus = Effect.fn(function* (
  table: Table,
  input: StatusChange,
) {
  const { id, status } = yield* Effect.try(() =>
    statusChangeSchema.parse(input),
  );
  const db = yield* Database;
  const { rowCount } = yield* db
    .update(table)
    .set({ status })
    .where(eq(table.id, id));
  if (rowCount === 1) invalidate(table, id);
  return rowCount === 1;
});
