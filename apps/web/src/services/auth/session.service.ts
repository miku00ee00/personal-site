import "server-only";
import { createHash } from "node:crypto";

import * as Clock from "effect/Clock";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { Env } from "#modules/app.layer";
import { defaultDictionary } from "#modules/dictionary";
import { ROUTES } from "#modules/routes/routes.const";

const SESSION_COOKIE = "auth_session";
const SESSION_SECONDS = 7 * 24 * 60 * 60;
const ISSUER = "personal-site";
const AUDIENCE = "dashboard";
const SUBJECT = "user";
const signingKey = (token: string) =>
  createHash("sha256").update(`${ISSUER}:auth-session:${token}`).digest();

// Resolve the cookie store in the current request, never in a shared layer.
const cookieStore = Effect.promise(() => cookies());

export class AuthError extends Data.TaggedError("AuthError") {
  override get message() {
    return defaultDictionary.sessionExpired;
  }
}

// Reuse verification only within the same server render and token lifetime.
const verifyToken = cache((value: string, token: string, second: number) =>
  jwtVerify(value, signingKey(token), {
    algorithms: ["HS256"],
    issuer: ISSUER,
    audience: AUDIENCE,
    subject: SUBJECT,
    maxTokenAge: SESSION_SECONDS,
    requiredClaims: ["iat", "exp"],
    currentDate: new Date(second * 1000),
  }),
);

export const isAuthed = Effect.gen(function* () {
  const store = yield* cookieStore;
  const value = store.get(SESSION_COOKIE)?.value;
  if (!value) return false;
  const env = yield* Env;
  const now = yield* Clock.currentTimeMillis;
  return yield* Effect.tryPromise(() =>
    verifyToken(value, env.AUTH_TOKEN, Math.floor(now / 1000)),
  ).pipe(Effect.isSuccess);
});

export const requireAuth = isAuthed.pipe(
  Effect.filterOrFail(Boolean, () => new AuthError()),
  Effect.asVoid,
);

export const requireAuthOrRedirect = requireAuth.pipe(
  Effect.catchTag("AuthError", () => Effect.sync(() => redirect(ROUTES.AUTH))),
);

export const startSession = Effect.gen(function* () {
  const env = yield* Env;
  const store = yield* cookieStore;
  const issuedAt = Math.floor((yield* Clock.currentTimeMillis) / 1000);
  const jwt = yield* Effect.tryPromise(() =>
    new SignJWT({})
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(SUBJECT)
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt(issuedAt)
      .setExpirationTime(issuedAt + SESSION_SECONDS)
      .sign(signingKey(env.AUTH_TOKEN)),
  );
  store.set(SESSION_COOKIE, jwt, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
});

export const endSession = Effect.gen(function* () {
  const store = yield* cookieStore;
  store.delete(SESSION_COOKIE);
});
