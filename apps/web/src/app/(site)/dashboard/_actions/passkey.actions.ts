"use server";

import {
  preparePasskeyRegistration,
  registerPasskey,
  removePasskey,
} from "#/services/auth/passkey.service";
import { withAuth } from "#/services/auth/session.service";

export const managePasskey = withAuth(preparePasskeyRegistration);
export const finishRegistration = withAuth(registerPasskey);
export const revokePasskey = withAuth(removePasskey);
