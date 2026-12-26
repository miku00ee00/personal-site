import { setTimeout as delay } from "node:timers/promises";

import { NextResponse } from "next/server";

import { ENV } from "#env/env.service";

export const proxy = async () => {
  if (!ENV.NEXT_DELAY_MS) return;

  await delay(ENV.NEXT_DELAY_MS);
  const response = NextResponse.next();
  response.headers.set("Server-Timing", `next-delay;dur=${ENV.NEXT_DELAY_MS}`);
  return response;
};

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
