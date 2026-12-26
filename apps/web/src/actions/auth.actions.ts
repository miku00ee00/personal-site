"use server";

import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { redirect } from "next/navigation";

import * as passkey from "#/services/auth/passkey.service";
import * as session from "#/services/auth/session.service";
import { ENV } from "#env/env.service";
import { ROUTES } from "#modules/routes/routes.const";

export const authenticateToken = async (token: string) => {
  if (token !== ENV.AUTH_TOKEN) return false;
  await session.startSession();
  return true;
};

export const beginPasskeyLogin = async () => passkey.beginPasskeyLogin();

export const authenticatePasskey = async (
  challenge: string,
  response: AuthenticationResponseJSON,
) => {
  if (!(await passkey.verifyPasskey(challenge, response))) return false;
  await session.startSession();
  return true;
};

export const logout = async () => session.endSession();

export const logoutAndRedirect = async () => {
  await session.endSession();
  redirect(ROUTES.AUTH);
};
