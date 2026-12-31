import { desc, eq } from "drizzle-orm";
import "server-only";
import * as Effect from "effect/Effect";

import { queryConfig } from "#/services/config.service";
import { posts } from "#db/db.table";
import { Database } from "#modules/app.layer";
import { SITE } from "#modules/config";
import { renderPostFeed } from "#modules/content/rss.helper";
import { ROUTES } from "#modules/routes/routes.const";
import { siteOrigin, siteUrl } from "#modules/routes/site-metadata.helper";

export const queryFeed = Effect.gen(function* () {
  const { id, title, published_at, excerpt, status } = posts;
  const db = yield* Database;
  const [site, items] = yield* Effect.all(
    [
      queryConfig(SITE),
      db
        .select({ id, title, published_at, excerpt })
        .from(posts)
        .where(eq(status, "show"))
        .orderBy(desc(published_at), id),
    ],
    { concurrency: 2 },
  );
  return renderPostFeed(items, siteOrigin, site.title);
});

export const queryLlms = Effect.gen(function* () {
  const meta = yield* queryConfig(SITE);
  return [
    `# ${meta.title}`,
    "",
    `> ${meta.publicDescription}`,
    "",
    "## Reading",
    "",
    `- [Posts](${siteUrl(ROUTES.POSTS)}): Essays on technology and everyday life, arranged by publication year.`,
    `- [Thoughts](${siteUrl(ROUTES.THOUGHTS)}): A journal of short observations and everyday moments, newest first.`,
    `- [RSS](${siteUrl(ROUTES.RSS)}): All public posts with excerpts and publication dates.`,
    "",
  ].join("\n");
});

export const querySitemap = Effect.gen(function* () {
  const { id, published_at, status } = posts;
  const db = yield* Database;
  const items = yield* db
    .select({ id })
    .from(posts)
    .where(eq(status, "show"))
    .orderBy(desc(published_at), id);
  return [
    ROUTES.HOME,
    ROUTES.POSTS,
    ROUTES.THOUGHTS,
    ROUTES.TERMINAL,
    ...items.map(({ id }) => ROUTES.POST(id)),
  ].map((path) => ({ url: siteUrl(path) }));
});
