import "server-only";
import { randomUUID } from "node:crypto";

import { and, eq, like, sql } from "drizzle-orm";
import * as Clock from "effect/Clock";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import { cookies, headers } from "next/headers";
import { z } from "zod";

import { configs } from "#db/db.table";
import { Database } from "#modules/app.layer";

const CHALLENGE_PREFIX = "auth.challenge.";
const CHALLENGE_SECONDS = 120;
const CHALLENGE = z.base64url().max(128);
const CHALLENGE_SCHEMA = z.object({
  origin: z.string(),
  challenge: CHALLENGE,
  user_handle: z.string().nullable(),
  expires_at: z.number(),
});

class InvalidPasskeyOrigin extends Data.TaggedError("InvalidPasskeyOrigin") {
  override get message() {
    return "Invalid passkey origin.";
  }
}

export const passkeyOrigin = Effect.gen(function* () {
  const request = yield* Effect.promise(() => headers());
  const origin = request.get("origin");
  const url = origin && URL.parse(origin);
  if (
    !url ||
    url.origin !== origin ||
    url.host !== request.get("host") ||
    (url.protocol !== "https:" &&
      !(url.protocol === "http:" && url.hostname === "localhost"))
  )
    return yield* new InvalidPasskeyOrigin();
  return url;
});

// Each prompt has its own HttpOnly cookie so tabs cannot replace one another's requests.
const cookieName = (challenge: string) => `passkey_${challenge}`;
const cookieStore = Effect.promise(() => cookies());

export const saveChallenge = Effect.fn(function* (
  origin: URL,
  challenge: string,
  userHandle: string | null = null,
) {
  const db = yield* Database;
  const id = randomUUID();
  const now = yield* Clock.currentTimeMillis;
  yield* db.batch([
    db
      .delete(configs)
      .where(
        and(
          like(configs.key, `${CHALLENGE_PREFIX}%`),
          sql`${configs.value}->'expires_at' <= to_jsonb(${now}::bigint)`,
        ),
      ),
    db.insert(configs).values({
      key: `${CHALLENGE_PREFIX}${id}`,
      value: {
        challenge,
        origin: origin.origin,
        user_handle: userHandle,
        expires_at: now + CHALLENGE_SECONDS * 1000,
      },
    }),
  ]);
  const jar = yield* cookieStore;
  jar.set(cookieName(challenge), id, {
    httpOnly: true,
    secure: origin.protocol === "https:",
    sameSite: "strict",
    path: "/",
    maxAge: CHALLENGE_SECONDS,
  });
});

export const consumeChallenge = Effect.fn(function* (challenge: string) {
  const origin = yield* passkeyOrigin;
  if (!CHALLENGE.safeParse(challenge).success) return;
  const jar = yield* cookieStore;
  const name = cookieName(challenge);
  const id = z.uuid().safeParse(jar.get(name)?.value);
  if (!id.success) return;
  jar.delete(name);

  // Only one request can claim the challenge, even if verification fails.
  const db = yield* Database;
  const rows = yield* db
    .delete(configs)
    .where(eq(configs.key, `${CHALLENGE_PREFIX}${id.data}`))
    .returning({ value: configs.value });
  const request = CHALLENGE_SCHEMA.safeParse(rows.at(0)?.value);
  const now = yield* Clock.currentTimeMillis;
  if (
    !request.success ||
    request.data.origin !== origin.origin ||
    request.data.challenge !== challenge ||
    request.data.expires_at <= now
  )
    return;
  return {
    userHandle: request.data.user_handle,
    verification: {
      expectedChallenge: challenge,
      expectedOrigin: origin.origin,
      expectedRPID: origin.hostname,
      requireUserVerification: true,
    },
  };
});
