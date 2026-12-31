import * as Effect from "effect/Effect";
import { NextResponse } from "next/server";

import { Env, runApp } from "#modules/app.layer";

export const proxy = () =>
  Effect.gen(function* () {
    const { NEXT_DELAY_MS } = yield* Env;
    if (!NEXT_DELAY_MS) return;

    yield* Effect.sleep(NEXT_DELAY_MS);
    const response = NextResponse.next();
    response.headers.set("Server-Timing", `next-delay;dur=${NEXT_DELAY_MS}`);
    return response;
  }).pipe(runApp);

export const config = {
  matcher: [
    {
      source: "/((?!_next/|_vercel/|api/|.*\\.[^/]+$).*)",
      has: [
        {
          type: "host",
          value: "([a-z0-9-]+\\.web\\.localhost|localhost|127\\.0\\.0\\.1)",
        },
      ],
    },
  ],
};
