import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { listPublicContent } from "#lib/server/content/public-content.service";
import { ROUTES } from "#lib/shared/routes/routes.const";
import { siteUrl } from "#lib/shared/routes/site-metadata.helper";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Resolve visibility at request time through the same tagged list as the archive.
  await connection();
  const posts = await listPublicContent("posts");
  return [
    ROUTES.HOME,
    ROUTES.POSTS,
    ROUTES.THOUGHTS,
    ...posts.map(({ id }) => ROUTES.POST(id)),
  ].map((path) => ({ url: siteUrl(path) }));
}
