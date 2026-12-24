"use server";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  type AuthenticationResponseJSON,
} from "@simplewebauthn/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ROUTES } from "#lib/shared/routes/routes.const";

import {
  passkeyOrigin,
  saveChallenge,
} from "../auth/passkey-challenge.service";
import {
  readPasskey,
  registerPasskey,
  removePasskey,
  verifyPasskey,
} from "../auth/passkey.service";
import {
  SESSION_COOKIE,
  startAdminSession,
  withAuth,
} from "../auth/session.service";
import { ENV } from "../env.schema";

const signIn = async () => {
  await startAdminSession();
  return redirect(ROUTES.DASHBOARD.POSTS);
};

export const login = async (token: string) => {
  if (token !== ENV.ADMIN_TOKEN) return { error: "Invalid token." };
  return signIn();
};

export const managePasskey = withAuth(async () => {
  const origin = await passkeyOrigin();
  const key = await readPasskey();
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
});

export const finishRegistration = withAuth(registerPasskey);
export const revokePasskey = withAuth(removePasskey);

export const beginPasskeyLogin = async () => {
  const origin = await passkeyOrigin();
  const key = await readPasskey();
  if (key?.rp_id !== origin.hostname) return null;
  const options = await generateAuthenticationOptions({
    rpID: key.rp_id,
    userVerification: "required",
  });
  await saveChallenge(origin, options.challenge);
  return options;
};

export const finishPasskeyLogin = async (
  challenge: string,
  response: AuthenticationResponseJSON,
) => {
  if (!(await verifyPasskey(challenge, response))) return false;
  return signIn();
};

export const logout = async () => {
  (await cookies()).delete(SESSION_COOKIE);
};

export const logoutAndRedirect = async () => {
  await logout();
  redirect(ROUTES.AUTH);
};
