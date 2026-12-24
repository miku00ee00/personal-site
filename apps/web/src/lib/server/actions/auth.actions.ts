"use server";
import {
  generateRegistrationOptions,
  type AuthenticationResponseJSON,
} from "@simplewebauthn/server";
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
} from "../auth/passkey.service";
import { withAuth } from "../auth/session.service";
import {
  authenticateToken,
  authenticatePasskey,
  logout,
} from "./visitor.actions";

export const login = async (token: string) => {
  if (!(await authenticateToken(token))) return { error: "Invalid token." };
  return redirect(ROUTES.DASHBOARD.POSTS);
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

export const finishPasskeyLogin = async (
  challenge: string,
  response: AuthenticationResponseJSON,
) => {
  if (!(await authenticatePasskey(challenge, response))) return false;
  return redirect(ROUTES.DASHBOARD.POSTS);
};

export const logoutAndRedirect = async () => {
  await logout();
  redirect(ROUTES.AUTH);
};
