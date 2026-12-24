import { sql } from "drizzle-orm";
import {
  check,
  index,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { JsonValue } from "type-fest";

import type { BlockDocument } from "#lib/shared/content/document.schema";

export const site = pgSchema("site");

const contentTable = <Name extends "posts" | "thoughts">(name: Name) =>
  site
    .table(
      name,
      {
        id: uuid().defaultRandom().primaryKey(),
        content: jsonb().$type<BlockDocument>().notNull(),
        status: text({ enum: ["hide", "show"] })
          .notNull()
          .default("hide"),
        published_at: timestamp({
          withTimezone: true,
          mode: "string",
        }).notNull(),
      },
      (t) => [
        check(
          `${name}_content_array`,
          sql`jsonb_typeof(${t.content}) = 'array'`,
        ),
        check(`${name}_status`, sql`${t.status} in ('hide','show')`),
        index(`${name}_published`).on(t.published_at.desc(), t.id),
        index(`${name}_visibility`).on(t.status),
      ],
    )
    .enableRLS();
export const posts = contentTable("posts");
export const thoughts = contentTable("thoughts");
export const configs = site
  .table(
    "configs",
    {
      key: text().primaryKey(),
      value: jsonb().$type<NonNullable<JsonValue>>().notNull(),
    },
    (t) => [check("key_not_empty", sql`btrim(${t.key}) <> ''`)],
  )
  .enableRLS();
