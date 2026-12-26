"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";

import { withAuth } from "#/services/auth/session.service";
import { db } from "#db/db.instance";
import { configs } from "#db/db.table";
import { CACHE_TAGS } from "#modules/cache";
import { GUESTBOOK } from "#modules/config";
import { ROUTES } from "#modules/routes/routes.const";

export const deleteGuestbookEntry = withAuth(async (entryId: string) => {
  const id = z.uuid().parse(entryId);
  const { rowCount } = await db
    .update(configs)
    .set({
      value: sql`jsonb_path_query_array(${configs.value}, '$[*] ? (@.id != $id)', jsonb_build_object('id', ${id}::text))`,
    })
    .where(
      sql`${eq(configs.key, GUESTBOOK)} and jsonb_typeof(${configs.value}) = 'array'`,
    );
  if (rowCount) updateTag(CACHE_TAGS.config(GUESTBOOK));
  revalidatePath(ROUTES.DASHBOARD.GUESTBOOK);
});
