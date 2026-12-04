import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import ThemeScript from "#components/shared/theme-script.component";
import { lightThemeClasses } from "#design/theme.helper";
import { readPublicPlaylist } from "#lib/server/audio/audio-assets.service";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import {
  feedAlternates,
  siteOrigin,
} from "#lib/shared/routes/site-metadata.helper";

import { DeskShell } from "./_components/layout/desk-shell.component";
import { Playback } from "./_components/record-player/playback.component";

import "lenis/dist/lenis.css";
import "./reset.css";
import "#design/stylex.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default: defaultDictionary.meta.siteTitle,
    template: "The Little Nest - %s",
  },
  description: defaultDictionary.meta.publicDescription,
  alternates: feedAlternates,
  icons: {
    icon: { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
  },
};
async function PublicPlayback() {
  const tracks = await readPublicPlaylist().catch((error: unknown) => {
    unstable_rethrow(error);
    console.error("Could not load the public playlist.", error);
    return [];
  });
  return <Playback tracks={tracks} />;
}
export default function SiteLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={lightThemeClasses.join(" ")}
    >
      <head>
        <ThemeScript />
      </head>
      <body>
        <DeskShell
          playback={
            <Suspense fallback={null}>
              <PublicPlayback />
            </Suspense>
          }
        >
          {children}
        </DeskShell>
      </body>
    </html>
  );
}
