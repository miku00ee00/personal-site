import { inArray, sql } from "drizzle-orm";
import "server-only";
import * as Effect from "effect/Effect";
import { pick } from "es-toolkit";
import { revalidateTag } from "next/cache";
import { z } from "zod";

import { configs } from "#db/db.table";
import { Database } from "#modules/app.layer";
import { CACHE_TAGS } from "#modules/cache";
import {
  configsSchema,
  configKeys,
  type ConfigKey,
  type LIKES,
  type VISITS,
} from "#modules/config";

export const queryConfigs = Effect.fn(function* <K extends ConfigKey>(
  ...keys: [K, ...K[]]
) {
  if (keys.some((key) => !configKeys.includes(key)) || !keys.length)
    return yield* Effect.fail(new Error("Invalid configuration keys."));
  const db = yield* Database;
  const rows = yield* db
    .select({ key: configs.key, value: configs.value })
    .from(configs)
    .where(inArray(configs.key, keys));
  const values = yield* Effect.try(() =>
    configsSchema.parse(
      Object.fromEntries(rows.map((row) => [row.key, row.value])),
    ),
  );
  return pick(values, keys);
});

export const queryConfig = <K extends ConfigKey>(key: K) =>
  queryConfigs(key).pipe(Effect.map((values) => values[key]));

const incrementSchema = z.int().positive();

export const incrementConfig = Effect.fn(function* (
  key: typeof LIKES | typeof VISITS,
  delta: number,
) {
  const amount = yield* Effect.try(() => incrementSchema.parse(delta));
  const db = yield* Database;
  const [row] = yield* db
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
});
