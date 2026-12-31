"use server";

import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { and, eq, sql } from "drizzle-orm";
import * as Effect from "effect/Effect";
import { z } from "zod";

import {
  consumeChallenge,
  passkeyOrigin,
  saveChallenge,
} from "#/services/auth/passkey-challenge.service";
import { didWritePasskey, readPasskey } from "#/services/auth/passkey.service";
import { requireAuth } from "#/services/auth/session.service";
import { configs } from "#db/db.table";
import { Database, runApp } from "#modules/app.layer";
import { PASSKEY, passkeySchema } from "#modules/config";

export const managePasskey = async () =>
  requireAuth.pipe(
    Effect.andThen(
      Effect.gen(function* () {
        const origin = yield* passkeyOrigin;
        const key = yield* readPasskey;
        if (key) return { id: key.id, domain: key.rp_id };
        const optionsJSON = yield* Effect.tryPromise(() =>
          generateRegistrationOptions({
            rpName: "Personal Site",
            rpID: origin.hostname,
            userName: "Admin",
            authenticatorSelection: {
              residentKey: "required",
              userVerification: "required",
            },
          }),
        );
        yield* saveChallenge(
          origin,
          optionsJSON.challenge,
          optionsJSON.user.id,
        );
        return { optionsJSON };
      }),
    ),
    runApp,
  );

export const finishRegistration = async (
  challenge: string,
  response: RegistrationResponseJSON,
) =>
  requireAuth.pipe(
    Effect.andThen(
      Effect.gen(function* () {
        const request = yield* consumeChallenge(challenge);
        if (!request?.userHandle) return false;
        const result = yield* Effect.tryPromise(() =>
          verifyRegistrationResponse({
            response,
            ...request.verification,
          }),
        ).pipe(Effect.orElseSucceed(() => null));
        if (!result?.verified) return false;
        const { credential } = result.registrationInfo;
        const value = yield* Effect.try(() =>
          passkeySchema.parse({
            id: credential.id,
            rp_id: request.verification.expectedRPID,
            user_handle: request.userHandle,
            public_key: Buffer.from(credential.publicKey).toString("base64url"),
            counter: credential.counter,
          }),
        );
        const db = yield* Database;
        const { rowCount } = yield* db
          .insert(configs)
          .values({ key: PASSKEY, value })
          .onConflictDoNothing();
        return didWritePasskey(rowCount);
      }),
    ),
    runApp,
  );

export const revokePasskey = async (id: string) =>
  requireAuth.pipe(
    Effect.andThen(
      Effect.gen(function* () {
        yield* passkeyOrigin;
        const credentialId = yield* Effect.try(() => z.base64url().parse(id));
        const db = yield* Database;
        const { rowCount } = yield* db
          .delete(configs)
          .where(
            and(
              eq(configs.key, PASSKEY),
              sql`${configs.value}->>'id' = ${credentialId}`,
            ),
          );
        return didWritePasskey(rowCount);
      }),
    ),
    runApp,
  );
