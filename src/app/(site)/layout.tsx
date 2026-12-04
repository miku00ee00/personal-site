import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import ThemeScript from "#components/shared/theme-script.component";
import { lightThemeClasses } from "#design/theme.helper";
import { readPublicAudioAssets } from "#lib/server/audio/audio-assets.service";
import { readPublicDeskConfiguration } from "#lib/server/desk/desk-configuration.service";
import { resolveTracks } from "#lib/shared/audio/audio.schema";

import { DeskShell } from "./_components/layout/desk-shell.component";

import "lenis/dist/lenis.css";
import "./reset.css";
import "#design/stylex.css";

export const metadata: Metadata = {
  title: {
    default: "The Little Nest",
    template: "The Little Nest - %s",
  },
  description: "A small corner for words, ideas, and everyday wonders.",
  alternates: {
    types: { "application/rss+xml": "/rss.xml" },
  },
  icons: {
    icon: { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
  },
};
async function readPlaylist() {
  try {
    const [configuration, assets] = await Promise.all([
      readPublicDeskConfiguration(),
      readPublicAudioAssets(),
    ]);
    const record = configuration.items.find((item) => item.type === "record");
    return resolveTracks(record?.config.tracks ?? [], assets);
  } catch (error) {
    unstable_rethrow(error);
    console.error("Could not load the public playlist.", error);
    return [];
  }
}

async function PublicShell({ children }: Readonly<{ children: ReactNode }>) {
  return <DeskShell tracks={await readPlaylist()}>{children}</DeskShell>;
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
        <Suspense fallback={null}>
          <PublicShell>{children}</PublicShell>
        </Suspense>
      </body>
    </html>
  );
}
