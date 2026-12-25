import "server-only";
import { desc, eq } from "drizzle-orm";
import { cacheTag } from "next/cache";

import { CACHE_TAGS } from "#lib/server/cache/cache-tags.const";
import { queryConfig } from "#lib/server/config/config.service";
import { renderPostFeed } from "#lib/server/content/rss.helper";
import { db } from "#lib/server/db/db.instance";
import { posts } from "#lib/server/db/db.table";
import { SITE } from "#lib/shared/config";
import { ROUTES } from "#lib/shared/routes/routes.const";
import { siteOrigin, siteUrl } from "#lib/shared/routes/site-metadata.helper";

export const queryFeed = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.posts, CACHE_TAGS.config(SITE));
  const { id, title, published_at, excerpt, status } = posts;
  const [site, items] = await Promise.all([
    queryConfig(SITE),
    db
      .select({ id, title, published_at, excerpt })
      .from(posts)
      .where(eq(status, "show"))
      .orderBy(desc(published_at), id),
  ]);
  return renderPostFeed(items, siteOrigin, site.title);
};

export const queryLlms = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.config(SITE));
  const meta = await queryConfig(SITE);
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
};

export const querySitemap = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.posts);

  const { id, published_at, status } = posts;
  const items = await db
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
};
