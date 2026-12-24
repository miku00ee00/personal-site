import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";

import { ENV } from "../env.schema";
import {
  createSessionToken,
  isValidSession,
  SESSION_SECONDS,
} from "./session.helper";

export const SESSION_COOKIE = "admin_session";
export class AdminAccessError extends Error {
  constructor() {
    super(defaultDictionary.sessionExpired);
  }
}
export const hasAdminSession = cache(async () =>
  isValidSession(
    (await cookies()).get(SESSION_COOKIE)?.value,
    ENV.ADMIN_TOKEN,
    new Date(),
  ),
);
export const requireAdmin = async () => {
  if (!(await hasAdminSession())) throw new AdminAccessError();
};
export const requireAdminPage = async () => {
  if (!(await hasAdminSession())) redirect(ROUTES.AUTH);
};

export const withAuth =
  <Args extends unknown[], T>(action: (...args: Args) => Promise<T>) =>
  async (...args: Args) => {
    await requireAdmin();
    return action(...args);
  };

export const startAdminSession = async () => {
  (await cookies()).set(
    SESSION_COOKIE,
    await createSessionToken(ENV.ADMIN_TOKEN, new Date()),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_SECONDS,
    },
  );
};
