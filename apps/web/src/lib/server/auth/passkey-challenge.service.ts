import "server-only";
import { randomUUID } from "node:crypto";

import { and, eq, like, sql } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { z } from "zod";

import { db } from "../db/db.instance";
import { configs } from "../db/db.table";

const CHALLENGE_PREFIX = "auth.challenge.";
const CHALLENGE_SECONDS = 120;
const CHALLENGE = z.base64url().max(128);
const CHALLENGE_SCHEMA = z.object({
  origin: z.string(),
  challenge: CHALLENGE,
  user_handle: z.string().nullable(),
  expires_at: z.number(),
});

export const passkeyOrigin = async () => {
  const request = await headers();
  const origin = request.get("origin");
  const url = new URL(origin ?? "");
  if (
    url.origin !== origin ||
    url.host !== request.get("host") ||
    (url.protocol !== "https:" &&
      !(url.protocol === "http:" && url.hostname === "localhost"))
  ) {
    throw new Error("Invalid passkey origin.");
  }
  return url;
};

// Each prompt has its own HttpOnly cookie so tabs cannot replace one another's requests.
const cookieName = (challenge: string) => `passkey_${challenge}`;

export const saveChallenge = async (
  origin: URL,
  challenge: string,
  userHandle: string | null = null,
) => {
  const id = randomUUID();
  const now = Date.now();
  await db
    .delete(configs)
    .where(
      and(
        like(configs.key, `${CHALLENGE_PREFIX}%`),
        sql`${configs.value}->'expires_at' <= to_jsonb(${now}::bigint)`,
      ),
    );
  await db.insert(configs).values({
    key: `${CHALLENGE_PREFIX}${id}`,
    value: {
      challenge,
      origin: origin.origin,
      user_handle: userHandle,
      expires_at: now + CHALLENGE_SECONDS * 1000,
    },
  });
  (await cookies()).set(cookieName(challenge), id, {
    httpOnly: true,
    secure: origin.protocol === "https:",
    sameSite: "strict",
    path: "/",
    maxAge: CHALLENGE_SECONDS,
  });
};

export const consumeChallenge = async (challenge: string) => {
  const origin = await passkeyOrigin();
  const jar = await cookies();
  const name = cookieName(CHALLENGE.parse(challenge));
  const id = z.uuid().safeParse(jar.get(name)?.value);
  if (!id.success) return;
  jar.delete(name);
  const rows = await db
    .delete(configs)
    .where(eq(configs.key, `${CHALLENGE_PREFIX}${id.data}`))
    .returning({ value: configs.value });
  const request = CHALLENGE_SCHEMA.safeParse(rows.at(0)?.value);
  if (
    !request.success ||
    request.data.origin !== origin.origin ||
    request.data.challenge !== challenge ||
    request.data.expires_at <= Date.now()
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
};
