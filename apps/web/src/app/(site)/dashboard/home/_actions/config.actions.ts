"use server";
import { sql } from "drizzle-orm";
import * as Effect from "effect/Effect";
import { updateTag } from "next/cache";
import type * as z from "zod";

import { requireAuth } from "#/services/auth/session.service";
import { configs } from "#db/db.table";
import { Database, runApp } from "#modules/app.layer";
import { CACHE_TAGS } from "#modules/cache";
import { configKeys, configsSchema } from "#modules/config";

export const saveConfigs = async (input: z.input<typeof configsSchema>) =>
  requireAuth.pipe(
    Effect.andThen(
      Effect.gen(function* () {
        const values = yield* Effect.try(() => configsSchema.parse(input));
        // Defaults fill missing rows on reads. Only replace explicitly submitted keys.
        const keys = configKeys.filter((key) => Object.hasOwn(input, key));
        if (!keys.length)
          return yield* Effect.fail(
            new Error("Submit at least one configuration."),
          );
        const rows = [];
        for (const key of keys) {
          const value = values[key];
          if (input[key] === undefined || value === undefined)
            return yield* Effect.fail(
              new Error(`Missing configuration value for ${key}.`),
            );
          rows.push({ key, value });
        }

        const db = yield* Database;
        yield* db
          .insert(configs)
          .values(rows)
          .onConflictDoUpdate({
            target: configs.key,
            set: { value: sql`excluded.value` },
          });

        for (const key of keys) updateTag(CACHE_TAGS.config(key));
      }),
    ),
    runApp,
  );
