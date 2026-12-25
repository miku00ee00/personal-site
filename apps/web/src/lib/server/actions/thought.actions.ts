"use server";
import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";

import {
  statusChangeSchema,
  type StatusChange,
} from "#lib/shared/content/content.schema";
import {
  thoughtSaveSchema,
  type ThoughtInput,
} from "#lib/shared/content/thought.schema";

import { withAuth } from "../auth/session.service";
import { CACHE_TAGS } from "../cache/cache-tags.const";
import { db } from "../db/db.instance";
import { thoughts } from "../db/db.table";

export const queryThought = withAuth(async (key: string) => {
  const { id, content, status, published_at } = thoughts;
  const rows = await db
    .select({ id, content, status, published_at })
    .from(thoughts)
    .where(eq(id, z.uuid().parse(key)));
  return rows.at(0);
});

export const saveThought = withAuth(async (input: ThoughtInput) => {
  const parsed = thoughtSaveSchema.safeParse(input);
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Check your thought." };
  const { id: key, ...values } = parsed.data;
  const rows = key
    ? await db
        .update(thoughts)
        .set(values)
        .where(eq(thoughts.id, key))
        .returning({ id: thoughts.id })
    : await db.insert(thoughts).values(values).returning({ id: thoughts.id });
  const id = rows.at(0)?.id;
  if (id) {
    updateTag(CACHE_TAGS.thoughts);
  }
  return { id };
});

export const deleteThought = withAuth(async (key: string) => {
  const id = z.uuid().parse(key);
  await db.delete(thoughts).where(eq(thoughts.id, id));
  updateTag(CACHE_TAGS.thoughts);
});

export const setThoughtStatus = withAuth(async (input: StatusChange) => {
  const { id, status } = statusChangeSchema.parse(input);
  const rows = await db
    .update(thoughts)
    .set({ status })
    .where(eq(thoughts.id, id))
    .returning({ id: thoughts.id });
  updateTag(CACHE_TAGS.thoughts);
  return rows.length > 0;
});
