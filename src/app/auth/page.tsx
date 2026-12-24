import * as stylex from "@stylexjs/stylex";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { space } from "#design/tokens/layout.stylex";
import { font } from "#design/tokens/typography.stylex";
import { hasAdminSession } from "#lib/server/auth/session.service";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";

import LoginForm from "./_components/login-form.component";

export const metadata: Metadata = {
  title: `Sign in · ${defaultDictionary.meta.siteTitle}`,
  robots: { index: false },
  icons: { icon: "/favicon.svg" },
};

const styles = stylex.create({
  main: {
    placeSelf: "center",
    width: "min(404px, 100% - 56px)",
  },
  title: {
    marginTop: 0,
    marginBottom: space.lg,
    fontFamily: font.handwritten,
    fontSize: "clamp(38px, 12vw, 60px)",
    fontWeight: font.regular,
    lineHeight: 1.25,
    letterSpacing: "-0.035em",
  },
});

const SignIn = async () => {
  if (await hasAdminSession()) redirect(ROUTES.DASHBOARD.POSTS);

  return (
    <main {...stylex.props(styles.main)}>
      <h1 {...stylex.props(styles.title)}>Welcome back.</h1>
      <LoginForm />
    </main>
  );
};

const AuthPage = () => (
  <Suspense fallback={null}>
    <SignIn />
  </Suspense>
);

export default AuthPage;
