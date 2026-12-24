import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { hasAdminSession } from "#lib/server/auth/session.service";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";

export const metadata: Metadata = {
  title: `Sign in · ${defaultDictionary.meta.siteTitle}`,
  robots: { index: false },
  icons: { icon: "/favicon.svg" },
};

const CheckAuth = async ({ children }: Readonly<{ children: ReactNode }>) => {
  if (await hasAdminSession()) redirect(ROUTES.DASHBOARD.POSTS);
  return <>{children}</>;
};

export default function Layout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <Suspense fallback={null}>
      <CheckAuth>{children}</CheckAuth>
    </Suspense>
  );
}
