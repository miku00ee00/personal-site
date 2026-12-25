import { desc, eq } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { cacheTag } from "next/cache";

import { CACHE_TAGS } from "#lib/server/cache/cache-tags.const";
import { db } from "#lib/server/db/db.instance";
import { posts } from "#lib/server/db/db.table";
import { ROUTES } from "#lib/shared/routes/routes.const";
import { siteUrl } from "#lib/shared/routes/site-metadata.helper";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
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
}
