import * as stylex from "@stylexjs/stylex";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { hasAdminSession } from "#lib/server/auth/session.service";
import { queryConfig } from "#lib/server/config/config.service";
import { CONFIG_KEYS } from "#lib/shared/config";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";
import ThemeToggle from "#site/components/theme/theme-toggle.component";
import { Magnetic } from "#site/components/ui/magnetic.component";
import { color } from "#site/design/tokens/color.stylex";
import { media, shape, space } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { LoginForm } from "./_components/login-form.component";

export const generateMetadata = async (): Promise<Metadata> => {
  const site = await queryConfig(CONFIG_KEYS.SITE);
  return {
    title: `Sign in · ${site.title}`,
    robots: { index: false },
  };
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
  layout: {
    minHeight: "100dvh",
    display: "grid",
    gridTemplateRows: "minmax(80px, 1fr) auto minmax(80px, 1fr)",
    gridTemplateColumns: "minmax(0, 1fr)",
    backgroundImage: `radial-gradient(ellipse at 50% 44%, ${color.warmGlow}, ${color.warmWash} 36%, transparent 70%), radial-gradient(${color.texture} 0.6px, transparent 0.6px)`,
    backgroundSize: "min(1150px, 125vw) 100%, 5px 5px",
    backgroundPosition: "center, left top",
    backgroundRepeat: "no-repeat, repeat",
  },
  toolbar: {
    alignSelf: "start",
    height: shape.header,
    paddingInline: { default: space.xl, [media.phone]: space.md },
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  home: {
    display: "inline-flex",
    alignItems: "center",
    gap: space.xs,
    minHeight: shape.touch,
    color: { default: color.text, ":hover": color.secondary },
    fontFamily: font.mono,
    fontSize: { default: font.bodySize, [media.phone]: font.small },
    textDecoration: "none",
    outlineOffset: space.xxs,
  },
});

const SignInPage = async () => {
  if (await hasAdminSession()) redirect(ROUTES.DASHBOARD.POSTS);
  return (
    <div {...stylex.props(styles.layout)}>
      <header {...stylex.props(styles.toolbar)}>
        <a href={ROUTES.HOME} {...stylex.props(styles.home)}>
          <Magnetic>
            <ArrowLeft size={17} aria-hidden />
            {defaultDictionary.errorPage.backHome}
          </Magnetic>
        </a>
        <ThemeToggle />
      </header>
      <main {...stylex.props(styles.main)}>
        <h1 {...stylex.props(styles.title)}>Welcome back.</h1>
        <LoginForm />
      </main>
    </div>
  );
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <SignInPage />
    </Suspense>
  );
}
