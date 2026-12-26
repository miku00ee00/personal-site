import "server-only";
import { inArray, sql } from "drizzle-orm";
import { pick } from "es-toolkit";
import { cacheTag, revalidateTag } from "next/cache";
import { z } from "zod";

import { db } from "#db/db.instance";
import { configs } from "#db/db.table";
import { CACHE_TAGS } from "#modules/cache";

import {
  configsSchema,
  configKeys,
  type ConfigKey,
  type Configs,
} from "./config.schema";
import type { LIKES } from "./schemas/likes.schema";
import type { VISITS } from "./schemas/visits.schema";

export const queryConfig = async <K extends ConfigKey>(
  key: K,
): Promise<Configs[K]> => (await queryConfigs(key))[key];
export const queryConfigs = async <K extends ConfigKey>(
  ...keys: [K, ...K[]]
): Promise<Pick<Configs, K>> => {
  "use cache";
  if (!keys.length || keys.some((key) => !configKeys.includes(key)))
    throw new Error("Invalid configuration keys.");
  const normalized = [...new Set(keys)].sort();

  cacheTag(...normalized.map(CACHE_TAGS.config));

  const rows = await db
    .select({ key: configs.key, value: configs.value })
    .from(configs)
    .where(inArray(configs.key, normalized));
  const values = configsSchema.parse(
    Object.fromEntries(rows.map((row) => [row.key, row.value])),
  );
  return pick(values, keys);
};

const incrementSchema = z.int().positive();

export const incrementConfig = async (
  key: typeof LIKES | typeof VISITS,
  delta = 0,
) => {
  if (delta === 0) return queryConfig(key);
  const amount = incrementSchema.parse(delta);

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
