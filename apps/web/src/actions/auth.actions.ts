"use server";

import {
  generateAuthenticationOptions,
  type AuthenticationResponseJSON,
} from "@simplewebauthn/server";
import * as Effect from "effect/Effect";
import { redirect } from "next/navigation";

import {
  passkeyOrigin,
  saveChallenge,
} from "#/services/auth/passkey-challenge.service";
import { readPasskey, verifyPasskey } from "#/services/auth/passkey.service";
import * as session from "#/services/auth/session.service";
import { Env, runApp } from "#modules/app.layer";
import { ROUTES } from "#modules/routes/routes.const";

export const authenticateToken = async (token: string) =>
  Effect.gen(function* () {
    const env = yield* Env;
    if (token !== env.AUTH_TOKEN) return false;
    yield* session.startSession;
    return true;
  }).pipe(runApp);

export const beginPasskeyLogin = async () =>
  Effect.gen(function* () {
    const origin = yield* passkeyOrigin;
    const key = yield* readPasskey;
    if (key?.rp_id !== origin.hostname) return null;
    const options = yield* Effect.tryPromise(() =>
      generateAuthenticationOptions({
        rpID: key.rp_id,
        userVerification: "required",
      }),
    );
    yield* saveChallenge(origin, options.challenge);
    return options;
  }).pipe(runApp);

export const authenticatePasskey = async (
  challenge: string,
  response: AuthenticationResponseJSON,
) =>
  Effect.gen(function* () {
    if (!(yield* verifyPasskey(challenge, response))) return false;
    yield* session.startSession;
    return true;
  }).pipe(runApp);

export const logout = async () => session.endSession.pipe(runApp);

export const logoutAndRedirect = async () => {
  await logout();
  redirect(ROUTES.AUTH);
};
