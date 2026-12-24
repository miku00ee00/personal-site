import { createHash } from "node:crypto";

import { jwtVerify, SignJWT } from "jose";

export const SESSION_SECONDS = 7 * 24 * 60 * 60;
const issuer = "personal-site";
const audience = "dashboard";
const signingKey = (token: string) =>
  createHash("sha256").update(`personal-site:admin-session:${token}`).digest();

export const createSessionToken = async (token: string, now: Date) => {
  const issuedAt = Math.floor(now.getTime() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("admin")
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + SESSION_SECONDS)
    .sign(signingKey(token));
};

export const isValidSession = async (
  value: string | undefined,
  token: string,
  now: Date,
) => {
  if (!value) return false;
  try {
    await jwtVerify(value, signingKey(token), {
      algorithms: ["HS256"],
      issuer,
      audience,
      subject: "admin",
      currentDate: now,
      maxTokenAge: SESSION_SECONDS,
      requiredClaims: ["iat", "exp"],
    });
    return true;
  } catch {
    return false;
  }
};
