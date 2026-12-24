import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { hasAdminSession } from "#lib/server/auth/session.service";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";

import SignIn from "./_components/sign-in.component";

export const metadata: Metadata = {
  title: `Sign in · ${defaultDictionary.meta.siteTitle}`,
  robots: { index: false },
  icons: { icon: "/favicon.svg" },
};

const SignInPage = async () => {
  if (await hasAdminSession()) redirect(ROUTES.DASHBOARD.POSTS);
  return <SignIn />;
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SignInPage />
    </Suspense>
  );
}
