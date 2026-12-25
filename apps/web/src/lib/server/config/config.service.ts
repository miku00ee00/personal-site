import "server-only";
import { inArray } from "drizzle-orm";
import { pick } from "es-toolkit";
import { cacheTag } from "next/cache";

import {
  configsSchema,
  configKeys,
  type ConfigKey,
  type Configs,
} from "#lib/shared/config";

import { CACHE_TAGS } from "../cache/cache-tags.const";
import { db } from "../db/db.instance";
import { configs } from "../db/db.table";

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
