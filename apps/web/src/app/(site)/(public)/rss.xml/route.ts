import { desc, eq } from "drizzle-orm";
import { cacheTag } from "next/cache";

import { CACHE_TAGS } from "#lib/server/cache/cache-tags.const";
import { queryConfig } from "#lib/server/config/config.service";
import { renderPostFeed } from "#lib/server/content/rss.helper";
import { db } from "#lib/server/db/db.instance";
import { posts } from "#lib/server/db/db.table";
import { CONFIG_KEYS } from "#lib/shared/config";
import { siteOrigin } from "#lib/shared/routes/site-metadata.helper";

const getFeed = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.posts, CACHE_TAGS.config(CONFIG_KEYS.SITE));
  const site = await queryConfig(CONFIG_KEYS.SITE);

  const { id, title, published_at, excerpt, status } = posts;
  const items = await db
    .select({ id, title, published_at, excerpt })
    .from(posts)
    .where(eq(status, "show"))
    .orderBy(desc(published_at), id);
  return renderPostFeed(items, siteOrigin, site.title);
};

export async function GET(): Promise<Response> {
  return new Response(await getFeed(), {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
    },
  });
}
