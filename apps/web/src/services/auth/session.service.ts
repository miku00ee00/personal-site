import "server-only";
import { createHash } from "node:crypto";

import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ENV } from "#env/env.service";
import { defaultDictionary } from "#modules/dictionary";
import { ROUTES } from "#modules/routes/routes.const";

const SESSION_COOKIE = "auth_session";
const SESSION_SECONDS = 7 * 24 * 60 * 60;
const ISSUER = "personal-site";
const AUDIENCE = "dashboard";
const SUBJECT = "user";
const SIGNING_KEY = createHash("sha256")
  .update(`${ISSUER}:auth-session:${ENV.AUTH_TOKEN}`)
  .digest();

export const isValidSession = async () => {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return false;
  try {
    await jwtVerify(value, SIGNING_KEY, {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
      subject: SUBJECT,
      maxTokenAge: SESSION_SECONDS,
      requiredClaims: ["iat", "exp"],
    });
    return true;
  } catch {
    return false;
  }
};

export class AuthError extends Error {
  constructor() {
    super(defaultDictionary.sessionExpired);
  }
}

export const requireAuth = async (onFailure: "throw" | "redirect") => {
  if (await isValidSession()) return;
  if (onFailure === "redirect") redirect(ROUTES.AUTH);
  throw new AuthError();
};

export const withAuth =
  <Args extends unknown[], T>(action: (...args: Args) => Promise<T>) =>
  async (...args: Args) => {
    await requireAuth("throw");
    return action(...args);
  };

export const startSession = async () => {
  const now = new Date();
  const issuedAt = Math.floor(now.getTime() / 1000);
  const cookiesStore = await cookies();
  const jwt = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(SUBJECT)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + SESSION_SECONDS)
    .sign(SIGNING_KEY);

  cookiesStore.set(SESSION_COOKIE, jwt, {
    httpOnly: true,
    secure: ENV.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
};

export const endSession = async () => {
  (await cookies()).delete(SESSION_COOKIE);
};
