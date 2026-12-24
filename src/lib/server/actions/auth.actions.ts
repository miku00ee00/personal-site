"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ROUTES } from "#lib/shared/routes/routes.const";

import { createSessionToken, SESSION_SECONDS } from "../auth/session.helper";
import { SESSION_COOKIE } from "../auth/session.service";
import { ENV } from "../env.schema";

const { ADMIN_TOKEN } = ENV;

export const login = async (token: string) => {
  if (token !== ADMIN_TOKEN) return { error: "Invalid token." };
  (await cookies()).set(
    SESSION_COOKIE,
    await createSessionToken(ADMIN_TOKEN, new Date()),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_SECONDS,
    },
  );
  redirect(ROUTES.DASHBOARD.POSTS);
};

export const logout = async () => {
  (await cookies()).delete(SESSION_COOKIE);
};

export const logoutAndRedirect = async () => {
  await logout();
  redirect(ROUTES.AUTH);
};
