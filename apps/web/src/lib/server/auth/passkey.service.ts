import "server-only";
import {
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { and, eq, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";

import { PASSKEY, passkeySchema } from "#lib/shared/config";

import { CACHE_TAGS } from "../cache/cache-tags.const";
import { queryConfig } from "../config/config.service";
import { db } from "../db/db.instance";
import { configs } from "../db/db.table";
import { consumeChallenge, passkeyOrigin } from "./passkey-challenge.service";

export const readPasskey = () => queryConfig(PASSKEY);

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
  const value = passkeySchema.parse({
    id: credential.id,
    rp_id: request.verification.expectedRPID,
    user_handle: request.userHandle,
    public_key: Buffer.from(credential.publicKey).toString("base64url"),
    counter: credential.counter,
  });
  const { rowCount } = await db
    .insert(configs)
    .values({ key: PASSKEY, value })
    .onConflictDoNothing();
  if (rowCount) updateTag(CACHE_TAGS.config(PASSKEY));
  return rowCount === 1;
};

export const removePasskey = async (id: string) => {
  await passkeyOrigin();
  const { rowCount } = await db
    .delete(configs)
    .where(
      and(
        eq(configs.key, PASSKEY),
        sql`${configs.value}->>'id' = ${z.base64url().parse(id)}`,
      ),
    );
  if (rowCount) updateTag(CACHE_TAGS.config(PASSKEY));
  return rowCount === 1;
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
  const { rowCount } = await db
    .update(configs)
    .set({
      value: { ...key, counter: result.authenticationInfo.newCounter },
    })
    .where(and(eq(configs.key, PASSKEY), eq(configs.value, key)));
  if (rowCount) updateTag(CACHE_TAGS.config(PASSKEY));
  return rowCount === 1;
};
