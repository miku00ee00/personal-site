import * as Effect from "effect/Effect";
import { NextResponse, type NextRequest } from "next/server";

import { isAuthed } from "#/services/auth/session.service";
import { Env, runApp } from "#modules/app.layer";
import { ROUTES } from "#modules/routes/routes.const";

export const proxy = (request: NextRequest) =>
  Effect.gen(function* () {
    const { pathname } = request.nextUrl;
    if (pathname.startsWith(ROUTES.DASHBOARD_ROOT)) {
      const signedIn = yield* isAuthed;
      if (!signedIn || pathname === ROUTES.DASHBOARD_ROOT) {
        const destination = signedIn ? ROUTES.DASHBOARD.POSTS : ROUTES.AUTH;
        return NextResponse.redirect(new URL(destination, request.url), {
          status: request.method === "POST" ? 303 : 307,
          headers: { "Cache-Control": "private, no-store" },
        });
      }
    }

    const { NEXT_DELAY_MS } = yield* Env;
    if (!NEXT_DELAY_MS) return;

    yield* Effect.sleep(NEXT_DELAY_MS);
    const response = NextResponse.next();
    response.headers.set("Server-Timing", `next-delay;dur=${NEXT_DELAY_MS}`);
    return response;
  }).pipe(runApp);

export const config = {
  matcher: [
    "/dashboard/:path*",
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
