import "server-only";
import { sql } from "drizzle-orm";
import { revalidateTag } from "next/cache";

import type { LIKES, VISITS } from "#lib/shared/config";

import { CACHE_TAGS } from "../cache/cache-tags.const";
import { db } from "../db/db.instance";
import { configs } from "../db/db.table";

export const increment = async (
  key: typeof LIKES | typeof VISITS,
  amount = 1,
) => {
  const [row] = await db
    .insert(configs)
    .values({ key, value: amount })
    .onConflictDoUpdate({
      target: configs.key,
      set: {
        value: sql`to_jsonb(${configs.value}::bigint + ${amount}::bigint)`,
      },
    })
    .returning({ value: sql`${configs.value}::bigint`.mapWith(Number) });
  revalidateTag(CACHE_TAGS.config(key), { expire: 0 });
  return row.value;
};
