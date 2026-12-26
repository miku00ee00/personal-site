import "server-only";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { and, eq, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";

import { db } from "#db/db.instance";
import { configs } from "#db/db.table";
import { CACHE_TAGS } from "#modules/cache";
import { PASSKEY, passkeySchema } from "#modules/config";
import { queryConfig } from "#modules/config/config.service";

import {
  consumeChallenge,
  passkeyOrigin,
  saveChallenge,
} from "./passkey-challenge.service";

export const beginPasskeyLogin = async () => {
  const origin = await passkeyOrigin();
  const key = await queryConfig(PASSKEY);
  if (key?.rp_id !== origin.hostname) return null;
  const options = await generateAuthenticationOptions({
    rpID: key.rp_id,
    userVerification: "required",
  });
  await saveChallenge(origin, options.challenge);
  return options;
};

export const preparePasskeyRegistration = async () => {
  const origin = await passkeyOrigin();
  const key = await queryConfig(PASSKEY);
  if (key) return { id: key.id, domain: key.rp_id };
  const optionsJSON = await generateRegistrationOptions({
    rpName: "Personal Site",
    rpID: origin.hostname,
    userName: "Admin",
    authenticatorSelection: {
      residentKey: "required",
      userVerification: "required",
    },
  });
  await saveChallenge(origin, optionsJSON.challenge, optionsJSON.user.id);
  return { optionsJSON };
};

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
  const key = await queryConfig(PASSKEY);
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
  if (rowCount !== 1) return false;
  updateTag(CACHE_TAGS.config(PASSKEY));
  return true;
};
