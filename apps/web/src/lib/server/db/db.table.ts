import {
  customType,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import type { JsonValue } from "type-fest";

import type { Status } from "#lib/shared/content/content.schema";
import type { BlockDocument } from "#lib/shared/content/document.schema";

export const site = pgSchema("site");

// Normalize PostgreSQL timestamps to ISO strings on read.
const publicationTime = customType<{ data: string; driverData: string }>({
  dataType: () => "timestamp with time zone",
  fromDriver: (value) => new Date(value).toISOString(),
});

const contentColumns = () => ({
  id: uuid().defaultRandom().primaryKey(),
  content: jsonb().$type<BlockDocument>().notNull(),
  status: text().$type<Status>().notNull().default("hide"),
  published_at: publicationTime().notNull(),
  character_count: integer().notNull(),
  excerpt: text().notNull(),
});

export const posts = site
  .table(
    "posts",
    {
      ...contentColumns(),
      title: text().notNull(),
    },
    (t) => [
      index("posts_published").on(t.published_at.desc(), t.id),
      index("posts_visibility").on(t.status),
    ],
  )
  .enableRLS();

export const thoughts = site
  .table("thoughts", contentColumns(), (t) => [
    index("thoughts_published").on(t.published_at.desc(), t.id),
    index("thoughts_visibility").on(t.status),
  ])
  .enableRLS();

export const configs = site
  .table("configs", {
    key: text().primaryKey(),
    value: jsonb().$type<NonNullable<JsonValue>>().notNull(),
  })
  .enableRLS();
