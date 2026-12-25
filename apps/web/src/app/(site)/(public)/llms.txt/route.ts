import { queryLlms } from "#lib/server/content/public-files.service";

export async function GET(): Promise<Response> {
  return new Response(await queryLlms(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
