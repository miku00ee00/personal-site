import * as stylex from "@stylexjs/stylex";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Suspense, type ReactNode } from "react";

import ThemeScript from "#components/shared/theme-script.component";
import { ImageViewer } from "#components/ui/image-viewer.component";
import { MODAL_ANCHOR } from "#components/ui/modal.const";
import { color } from "#design/tokens/color.stylex";
import { font } from "#design/tokens/typography.stylex";

import RootProviders from "./_components/root-providers.component";

import "#design/stylex.css";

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

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning {...stylex.props(styles.document)}>
      <head>
        <ThemeScript />
      </head>
      <body
        {...stylex.props(styles.body)}
        style={{ anchorName: MODAL_ANCHOR.BODY }}
      >
        <SpeedInsights />
        <RootProviders>
          {children}
          <Suspense fallback={null}>
            <ImageViewer />
          </Suspense>
        </RootProviders>
      </body>
    </html>
  );
}
