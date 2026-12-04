import { connection } from "next/server";

import { listPublicContent } from "#lib/server/content/public-content.service";
import { renderPostFeed } from "#lib/server/content/rss.helper";
import { siteOrigin } from "#lib/shared/routes/site-metadata.helper";

export async function GET(): Promise<Response> {
  await connection();
  const posts = await listPublicContent("posts");
  return new Response(renderPostFeed(posts, siteOrigin), {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
