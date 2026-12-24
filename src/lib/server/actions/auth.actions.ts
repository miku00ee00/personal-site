"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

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
      secure: ENV.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_SECONDS,
    },
  );
  redirect("/dashboard/posts");
};

export const logout = async () => {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/auth");
};
