import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";

import { CACHE_TAGS } from "#lib/server/cache/cache-tags.const";
import { db } from "#lib/server/db/db.instance";
import { configs, posts, thoughts } from "#lib/server/db/db.table";
import { statistics } from "#lib/server/db/db.view";
import { GUESTBOOK } from "#lib/shared/config";
import type { CmsBlock } from "#lib/shared/content/blocknote.schema";
import { documentTitle } from "#lib/shared/content/document.helper";
import { createDirectory } from "#terminal/helpers/files.helper";

import { thoughtTitle } from "./document.service";

export const queryDirectory = async () => {
  "use cache";
  // Counter snapshots age with the directory. The client refreshes them separately.
  cacheLife({ revalidate: 10 * 60 });
  cacheTag(CACHE_TAGS.posts, CACHE_TAGS.thoughts, CACHE_TAGS.config(GUESTBOOK));

  const [articles, notes, guestbook, [stats]] = await db.batch(
    [
      db
        .select({ id: posts.id, title: posts.title })
        .from(posts)
        .where(eq(posts.status, "show"))
        .orderBy(desc(posts.published_at), posts.id),
      db
        .select({
          id: thoughts.id,
          published: thoughts.published_at,
          excerpt: thoughts.excerpt,
          heading: sql<CmsBlock | null>`jsonb_path_query_first(
            ${thoughts.content}, '$[*] ? (@.type == "heading")'
          ) - 'children'`,
        })
        .from(thoughts)
        .where(eq(thoughts.status, "show"))
        .orderBy(desc(thoughts.published_at), thoughts.id),
      db
        .select({
          id: sql<string>`note.id`,
          name: sql<string>`note.name`,
          date: sql<string>`note.date`,
        })
        .from(sql`jsonb_to_recordset((
          select ${configs.value} from ${configs} where ${configs.key} = ${GUESTBOOK}
        )) as note(id text, name text, date text)`)
        .orderBy(sql`note.date::timestamptz desc, note.id desc`),
      db
        .select({ likes: statistics.likes, visits: statistics.visits })
        .from(statistics),
    ],
    { readOnly: true, isolation: "repeatable read" },
  );

  return createDirectory({
    posts: articles,
    thoughts: notes.map(({ id, published, excerpt, heading }) => ({
      id,
      title: thoughtTitle(
        heading ? documentTitle([heading]) : "",
        excerpt,
        published,
      ),
    })),
    guestbook,
    stats,
  });
};
