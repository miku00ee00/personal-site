import "server-only";
import {
  verifyAuthenticationResponse,
  type AuthenticationResponseJSON,
} from "@simplewebauthn/server";
import { and, eq } from "drizzle-orm";
import * as Effect from "effect/Effect";
import { updateTag } from "next/cache";

import { queryConfig } from "#/services/config.service";
import { configs } from "#db/db.table";
import { Database } from "#modules/app.layer";
import { CACHE_TAGS } from "#modules/cache";
import { PASSKEY } from "#modules/config";

import { consumeChallenge } from "./passkey-challenge.service";

export const readPasskey = queryConfig(PASSKEY);

export const didWritePasskey = (rowCount: number | null) => {
  if (rowCount !== 1) return false;
  updateTag(CACHE_TAGS.config(PASSKEY));
  return true;
};

export const verifyPasskey = Effect.fn(function* (
  challenge: string,
  response: AuthenticationResponseJSON,
) {
  const request = yield* consumeChallenge(challenge);
  if (request?.userHandle !== null) return false;
  const key = yield* readPasskey;
  if (key?.rp_id !== request.verification.expectedRPID) return false;
  const result = yield* Effect.tryPromise(() =>
    verifyAuthenticationResponse({
      response,
      ...request.verification,
      credential: {
        id: key.id,
        publicKey: Buffer.from(key.public_key, "base64url"),
        counter: key.counter,
      },
    }),
  ).pipe(Effect.orElseSucceed(() => null));
  if (
    !result?.verified ||
    response.id !== key.id ||
    response.response.userHandle !== key.user_handle
  )
    return false;
  // A concurrent revocation, replacement or counter change wins.
  const db = yield* Database;
  const { rowCount } = yield* db
    .update(configs)
    .set({
      value: { ...key, counter: result.authenticationInfo.newCounter },
    })
    .where(and(eq(configs.key, PASSKEY), eq(configs.value, key)));
  return didWritePasskey(rowCount);
});
