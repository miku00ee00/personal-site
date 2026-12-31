import { getFeed } from "#app/_queries";

export async function GET(): Promise<Response> {
  return new Response(await getFeed(), {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
    },
  });
}
