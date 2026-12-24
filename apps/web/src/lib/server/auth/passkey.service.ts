import "server-only";
import {
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "../db/db.instance";
import { configs } from "../db/db.table";
import { readConfig } from "../desk/config.service";
import { consumeChallenge, passkeyOrigin } from "./passkey-challenge.service";

const PASSKEY_KEY = "auth.passkey";
const PASSKEY_SCHEMA = z.object({
  id: z.base64url(),
  rp_id: z.string(),
  user_handle: z.base64url(),
  public_key: z.base64url(),
  counter: z.int().nonnegative(),
});

export const readPasskey = async () =>
  PASSKEY_SCHEMA.optional().parse(await readConfig(PASSKEY_KEY));

export const registerPasskey = async (
  challenge: string,
  response: RegistrationResponseJSON,
) => {
  const request = await consumeChallenge(challenge);
  if (!request?.userHandle) return false;
  const result = await verifyRegistrationResponse({
    response,
    ...request.verification,
  }).catch(() => null);
  if (!result?.verified) return false;
  const { credential } = result.registrationInfo;
  const value = PASSKEY_SCHEMA.parse({
    id: credential.id,
    rp_id: request.verification.expectedRPID,
    user_handle: request.userHandle,
    public_key: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter,
  });
  const { count } = await db
    .insert(configs)
    .values({ key: PASSKEY_KEY, value })
    .onConflictDoNothing();
  return count === 1;
};

export const removePasskey = async (id: string) => {
  await passkeyOrigin();
  const { count } = await db
    .delete(configs)
    .where(
      and(
        eq(configs.key, PASSKEY_KEY),
        sql`${configs.value}->>'id' = ${z.base64url().parse(id)}`,
      ),
    );
  return count === 1;
};

export const verifyPasskey = async (
  challenge: string,
  response: AuthenticationResponseJSON,
) => {
  const request = await consumeChallenge(challenge);
  if (request?.userHandle !== null) return false;
  const key = await readPasskey();
  if (key?.rp_id !== request.verification.expectedRPID) return false;
  const result = await verifyAuthenticationResponse({
    response,
    ...request.verification,
    credential: {
      id: key.id,
      publicKey: Buffer.from(key.public_key, "base64url"),
      counter: key.counter,
    },
  }).catch(() => null);
  if (
    !result?.verified ||
    response.id !== key.id ||
    response.response.userHandle !== key.user_handle
  )
    return false;
  // A concurrent revocation, replacement or counter change wins.
  const { count } = await db
    .update(configs)
    .set({
      value: { ...key, counter: result.authenticationInfo.newCounter },
    })
    .where(and(eq(configs.key, PASSKEY_KEY), eq(configs.value, key)));
  return count === 1;
};
