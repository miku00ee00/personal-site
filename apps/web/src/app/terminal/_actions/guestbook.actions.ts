"use server";

import { randomUUID } from "node:crypto";

import { sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import type { z } from "zod";

import { db } from "#db/db.instance";
import { configs } from "#db/db.table";
import { CACHE_TAGS } from "#modules/cache";
import { GUESTBOOK, guestbookSubmissionSchema } from "#modules/config";

export const submitGuestbook = async (
  draft: z.input<typeof guestbookSubmissionSchema>,
) => {
  const entry = {
    ...guestbookSubmissionSchema.parse(draft),
    id: randomUUID(),
    date: new Date().toISOString(),
  };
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
