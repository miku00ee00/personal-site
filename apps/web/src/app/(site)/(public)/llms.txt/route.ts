import { getLlms } from "#app/_queries";

export async function GET(): Promise<Response> {
  return new Response(await getLlms(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
