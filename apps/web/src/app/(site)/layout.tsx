import * as stylex from "@stylexjs/stylex";
import { Suspense, type ReactNode } from "react";

import { VercelAnalytics } from "#components/vercel-analytics.component";
import { Env, runApp } from "#modules/app.layer";
import { birdIcons } from "#modules/routes/site-metadata.helper";
import { ThemeScript } from "#site/components/theme/theme-script.component";
import { ImageViewer } from "#site/components/ui/image/image-viewer.component";
import { MODAL_ANCHOR } from "#site/components/ui/modal/modal.const";
import { color } from "#site/design/tokens/color.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { LayoutProviders } from "./layout.client";

import "#site/design/stylex.css";

export const metadata = { icons: birdIcons() };

const styles = stylex.create({
  document: {
    backgroundColor: color.canvas,
    color: color.text,
    colorScheme: {
      default: "light dark",
      ':is([data-theme="light"])': "light",
      ':is([data-theme="dark"])': "dark",
    },
    fontFamily: font.body,
    "--root-focus": color.focus,
    "--root-scrollbar": color.scrollbar,
    "--root-line": color.line,
  },
  body: { margin: 0 },
});

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const { VERCEL } = await Env.pipe(runApp);
  return (
    <html lang="en" suppressHydrationWarning {...stylex.props(styles.document)}>
      <head>
        <ThemeScript />
      </head>
      <body
        {...stylex.props(styles.body)}
        style={{ anchorName: MODAL_ANCHOR.BODY }}
      >
        {VERCEL && (
          <Suspense fallback={null}>
            <VercelAnalytics />
          </Suspense>
        )}
        <LayoutProviders>
          {children}
          <Suspense fallback={null}>
            <ImageViewer />
          </Suspense>
        </LayoutProviders>
      </body>
    </html>
  );
}
