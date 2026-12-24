import type * as z from "zod";

import { hasSameOrigin } from "#lib/server/actions/request-origin.helper";

export async function visitorResponse(operation: () => Promise<unknown>) {
  try {
    return Response.json(await operation(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}

export async function visitorWrite<T>(
  request: Request,
  schema: z.ZodType<T>,
  operation: (input: T) => Promise<unknown>,
) {
  if (!hasSameOrigin(request)) return new Response(null, { status: 403 });
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    return new Response(null, { status: 415 });
  // Bound the actual body even if the request has no Content-Length.
  const reader = request.body?.getReader();
  if (!reader) return new Response(null, { status: 400 });
  const bytes = new Uint8Array(8192);
  let length = 0;
  let input: unknown;
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (length + chunk.value.length > bytes.length) {
        await reader.cancel();
        return new Response(null, { status: 413 });
      }
      bytes.set(chunk.value, length);
      length += chunk.value.length;
    }
    input = JSON.parse(new TextDecoder().decode(bytes.subarray(0, length)));
  } catch {
    return new Response(null, { status: 400 });
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return new Response(null, { status: 400 });
  return visitorResponse(() => operation(parsed.data));
}
