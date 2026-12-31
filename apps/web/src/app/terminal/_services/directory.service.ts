import { desc, eq, sql } from "drizzle-orm";
import "server-only";
import * as Effect from "effect/Effect";

import { posts, thoughts } from "#db/db.table";
import { statistics } from "#db/db.view";
import { Database } from "#modules/app.layer";
import type { CmsBlock } from "#modules/content/blocknote.schema";
import { documentTitle } from "#modules/content/document.helper";
import { createDirectory } from "#terminal/helpers/filesystem.helper";

import { thoughtTitle } from "./document.service";

export const queryDirectory = Effect.gen(function* () {
  const db = yield* Database;
  const [articles, notes, [stats]] = yield* db.batch(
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
        .select({ likes: statistics.likes, visits: statistics.visits })
        .from(statistics),
    ],
    { readOnly: true, isolation: "repeatable read" },
  );

  const files = createDirectory({
    posts: articles,
    thoughts: notes.map(({ id, published, excerpt, heading }) => ({
      id,
      title: thoughtTitle(
        heading ? documentTitle([heading]) : "",
        excerpt,
        published,
      ),
    })),
  });
  return { files, stats };
});
