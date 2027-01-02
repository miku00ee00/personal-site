import * as stylex from "@stylexjs/stylex";
import { Provider as JotaiProvider } from "jotai/react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense, type ReactNode } from "react";

import { getAuthStatus } from "#app/terminal/_queries";
import { PublicServices } from "#components/public-services.component";
import { VercelAnalytics } from "#components/vercel-analytics.component";
import { Env, runApp } from "#modules/app.layer";
import { ROUTES } from "#modules/routes/routes.const";
import {
  birdIcons,
  pageAlternates,
  siteOrigin,
} from "#modules/routes/site-metadata.helper";
import { AuthProvider } from "#terminal/components/auth-provider.component";
import { ansi } from "#terminal/design/tokens/terminal.stylex";

import { LayoutServices, LayoutViewport } from "./layout.client";

import "./_design/stylex.css";

const styles = stylex.create({
  terminal: {
    backgroundColor: ansi.background,
    color: ansi.text,
    colorScheme: "dark",
    display: "block",
    width: "100%",
    height: "100dvh",
    containerName: "terminal",
    containerType: "size",
    overflow: "clip",
    cursor: "auto",
    textAlign: "left",
    fontFamily: '"DejaVu Sans Mono", Menlo, "Liberation Mono", monospace',
    fontWeight: 400,
    lineHeight: 1.48,
    fontStyle: "normal",
    fontVariantLigatures: "none",
    "::selection": { backgroundColor: ansi.text, color: ansi.background },
  },
});

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: "NestOS",
  description:
    "NestOS is a terminal-based operating system that runs in your browser. Explore the terminal, run commands, and discover the features of this unique web-based OS.",
  alternates: pageAlternates(ROUTES.TERMINAL),
  icons: birdIcons("headphones"),
};

const Providers = ({ children }: Readonly<{ children: ReactNode }>) => (
  <JotaiProvider>
    <AuthProvider authenticated={getAuthStatus()}>{children}</AuthProvider>
  </JotaiProvider>
);

const Screen = async ({ children }: Readonly<{ children: ReactNode }>) => {
  const { VERCEL } = await Env.pipe(runApp);
  const destination = (await headers()).get("sec-fetch-dest");
  return (
    <main {...stylex.props(styles.terminal)} aria-label="Nest terminal">
      <LayoutServices>
        {destination === "document" && (
          <>
            {VERCEL && <VercelAnalytics />}
            <PublicServices />
          </>
        )}
      </LayoutServices>
      <LayoutViewport framed={destination === "iframe"}>
        {children}
      </LayoutViewport>
    </main>
  );
};

export default function Layout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Suspense
          fallback={<div {...stylex.props(styles.terminal)} aria-busy="true" />}
        >
          <Providers>
            <Screen>{children}</Screen>
          </Providers>
        </Suspense>
      </body>
    </html>
  );
}
