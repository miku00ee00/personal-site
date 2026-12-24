"use client";

import * as stylex from "@stylexjs/stylex";
import { LazyMotion, domAnimation } from "framer-motion";
import { Provider } from "jotai/react";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import ThemeScript from "#components/shared/theme-script.component";
import ThemeToggle from "#components/shared/theme-toggle.component";
import ToastProvider from "#components/shared/toast-provider.component";
import { Magnetic } from "#components/ui/magnetic.component";
import { lightThemeClasses } from "#design/theme.helper";
import {
  color,
  font,
  lighting,
  material,
  media,
  shape,
  space,
} from "#design/tokens.stylex";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";

import "#design/stylex.css";

const styles = stylex.create({
  body: {
    minHeight: "100dvh",
    margin: 0,
    display: "grid",
    gridTemplateRows: "minmax(80px, 1fr) auto minmax(80px, 1fr)",
    gridTemplateColumns: "minmax(0, 1fr)",
    backgroundColor: color.canvas,
    backgroundImage: `radial-gradient(ellipse at 50% 44%, ${material.glow}, ${lighting.warmth} 36%, transparent 70%), radial-gradient(${color.texture} 0.6px, transparent 0.6px)`,
    backgroundSize: "min(1150px, 125vw) 100%, 5px 5px",
    backgroundPosition: "center, left top",
    backgroundRepeat: "no-repeat, repeat",
    color: color.text,
    fontFamily: font.body,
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

const AuthLayout = ({ children }: Readonly<{ children: ReactNode }>) => (
  <html
    lang="en"
    suppressHydrationWarning
    className={lightThemeClasses.join(" ")}
  >
    <head>
      <ThemeScript />
    </head>
    <body {...stylex.props(styles.body)}>
      <Provider>
        <LazyMotion features={domAnimation}>
          <header {...stylex.props(styles.toolbar)}>
            <a href={ROUTES.HOME} {...stylex.props(styles.home)}>
              <Magnetic>
                <ArrowLeft size={17} aria-hidden />
                {defaultDictionary.errorPage.backHome}
              </Magnetic>
            </a>
            <ThemeToggle />
          </header>
          {children}
        </LazyMotion>
        <ToastProvider />
      </Provider>
    </body>
  </html>
);

export default AuthLayout;
