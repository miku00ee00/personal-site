import { sql } from "drizzle-orm";
import { bigint, integer } from "drizzle-orm/pg-core";

import { configs, posts, site, thoughts } from "./db.table";

// Grant public database readers access only to these projections.
export const publishedPosts = site.view("published_posts").as((q) =>
  q
    .select()
    .from(posts)
    .where(sql`${posts.status} = 'show'`),
);
export const publishedThoughts = site.view("published_thoughts").as((q) =>
  q
    .select()
    .from(thoughts)
    .where(sql`${thoughts.status} = 'show'`),
);

export const statistics = site.view("statistics", {
  posts: integer().notNull(),
  thoughts: integer().notNull(),
  guestbook: integer().notNull(),
  likes: bigint({ mode: "number" }).notNull(),
  visits: bigint({ mode: "number" }).notNull(),
}).as(sql`
  select
    (select count(*)::int from ${publishedPosts}) as posts,
    (select count(*)::int from ${publishedThoughts}) as thoughts,
    (select count(*)::int from jsonb_array_elements(
      (select value -> 'entries' from ${configs} where key = 'desk.guestbook')
    ) entry where entry ->> 'status' is distinct from 'hide') as guestbook,
    coalesce((select value::bigint from ${configs} where key = 'desk.likes'), 0) as likes,
    coalesce((select value::bigint from ${configs} where key = 'desk.visits'), 0) as visits
`);
