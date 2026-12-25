import "server-only";
import { randomUUID } from "node:crypto";

import { eq, sql } from "drizzle-orm";
import { updateTag } from "next/cache";

import { GUESTBOOK, guestbookSchema } from "#lib/shared/config";
import type { GuestbookDraft } from "#lib/shared/desk/desk.schema";

import { requireAdmin } from "../auth/session.service";
import { CACHE_TAGS } from "../cache/cache-tags.const";
import { queryConfig } from "../config/config.service";
import { db } from "../db/db.instance";
import { configs } from "../db/db.table";

export const readPublicGuestbook = async (page: number) => {
  const entries = await queryConfig(GUESTBOOK);
  entries.sort(
    (a, b) =>
      Date.parse(b.date) - Date.parse(a.date) || b.id.localeCompare(a.id),
  );
  return {
    entries: entries.slice(page * 50, (page + 1) * 50),
    total: entries.length,
  };
};

export const listManagedGuestbook = async (page: number) => {
  await requireAdmin();
  return readPublicGuestbook(page);
};

export const readPublicNote = async (id: string) => {
  const rows = await db
    .select({
      note: sql`jsonb_path_query_first(
        ${configs.value}, '$[*] ? (@.id == $id)', jsonb_build_object('id', ${id}::text)
      )`,
    })
    .from(configs)
    .where(eq(configs.key, GUESTBOOK));
  const note = rows.at(0)?.note;
  return note ? guestbookSchema.parse(note) : null;
};

export const addGuestbookEntry = async (draft: GuestbookDraft) => {
  const entry = guestbookSchema.parse({
    ...draft,
    id: randomUUID(),
    date: new Date().toISOString(),
  });
  const { rowCount } = await db
    .insert(configs)
    .values({ key: GUESTBOOK, value: [entry] })
    .onConflictDoUpdate({
      target: configs.key,
      set: { value: sql`excluded.value || ${configs.value}` },
      setWhere: sql`jsonb_typeof(${configs.value}) = 'array'`,
    });
  if (!rowCount) throw new Error("Migrate the guestbook before publishing.");
  updateTag(CACHE_TAGS.config(GUESTBOOK));
  return entry;
};

export const removeGuestbookEntry = async (id: string) => {
  const { rowCount } = await db
    .update(configs)
    .set({
      value: sql`jsonb_path_query_array(${configs.value}, '$[*] ? (@.id != $id)', jsonb_build_object('id', ${id}::text))`,
    })
    .where(
      sql`${eq(configs.key, GUESTBOOK)} and jsonb_typeof(${configs.value}) = 'array'`,
    );
  if (rowCount) updateTag(CACHE_TAGS.config(GUESTBOOK));
};
