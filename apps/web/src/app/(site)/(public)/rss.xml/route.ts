import { queryFeed } from "#lib/server/content/public-files.service";

export async function GET(): Promise<Response> {
  return new Response(await queryFeed(), {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
    },
  });
}
