import { sql } from "drizzle-orm";
import { bigint, integer } from "drizzle-orm/pg-core";

import { LIKES, VISITS } from "../config";
import { configs, posts, site, thoughts } from "./db.table";

export const statistics = site.view("statistics", {
  posts: integer().notNull(),
  thoughts: integer().notNull(),
  likes: bigint({ mode: "number" }).notNull(),
  visits: bigint({ mode: "number" }).notNull(),
}).as(sql`
  select
    (select count(*)::int from ${posts} where status = 'show') as posts,
    (select count(*)::int from ${thoughts} where status = 'show') as thoughts,
    coalesce((select value::bigint from ${configs} where key = ${LIKES}), 0) as likes,
    coalesce((select value::bigint from ${configs} where key = ${VISITS}), 0) as visits
`);
