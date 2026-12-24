import "server-only";
import { desc, eq } from "drizzle-orm";

import {
  contentRecordSchema,
  type Status,
  type ContentInput,
  type ContentKind,
  type ContentRecord,
} from "#lib/shared/content/content.schema";

import { requireAdmin } from "../auth/session.service";
import { db } from "../db/db.instance";
import { posts, thoughts } from "../db/db.table";

const tables = { posts, thoughts };

export const listContent = async (kind: ContentKind, page = 0) => {
  await requireAdmin();
  const table = tables[kind];
  const rows = await db
    .select()
    .from(table)
    .orderBy(desc(table.published_at), table.id)
    .offset(page * 30)
    .limit(31);
  return {
    items: rows.slice(0, 30).map((row) => contentRecordSchema.parse(row)),
    hasMore: rows.length > 30,
  };
};
export const readContent = async (
  kind: ContentKind,
  id: string,
): Promise<ContentRecord | undefined> => {
  await requireAdmin();
  const table = tables[kind];
  const row = (await db.select().from(table).where(eq(table.id, id))).at(0);
  if (row) return { ...contentRecordSchema.parse(row), kind };
};
export const writeContent = async ({
  kind,
  id,
  ...values
}: Readonly<ContentInput>) => {
  const table = tables[kind];
  const result = id
    ? db
        .update(table)
        .set(values)
        .where(eq(table.id, id))
        .returning({ id: table.id })
    : db.insert(table).values(values).returning({ id: table.id });
  return (await result).at(0)?.id;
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
