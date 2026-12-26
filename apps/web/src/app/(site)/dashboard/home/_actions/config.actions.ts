"use server";
import { sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import type * as z from "zod";

import { withAuth } from "#/services/auth/session.service";
import { db } from "#db/db.instance";
import { configs } from "#db/db.table";
import { CACHE_TAGS } from "#modules/cache";
import { configKeys, configsSchema } from "#modules/config";

export const saveConfigs = withAuth(
  async (input: z.input<typeof configsSchema>) => {
    const values = configsSchema.parse(input);
    // Defaults fill missing rows on reads. Only replace explicitly submitted keys.
    const keys = configKeys.filter((key) => Object.hasOwn(input, key));
    if (!keys.length) throw new Error("Submit at least one configuration.");
    const rows = keys.map((key) => {
      const value = values[key];
      if (input[key] === undefined || value === undefined)
        throw new Error(`Missing configuration value for ${key}.`);
      return { key, value };
    });
    await db
      .insert(configs)
      .values(rows)
      .onConflictDoUpdate({
        target: configs.key,
        set: { value: sql`excluded.value` },
      });
    for (const key of keys) updateTag(CACHE_TAGS.config(key));
  },
);
