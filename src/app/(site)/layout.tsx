import type { Metadata } from "next";
import { unstable_rethrow } from "next/navigation";
import { after, connection } from "next/server";
import { Suspense, type ReactNode } from "react";

import { readPublicPlaylist } from "#lib/server/audio/audio-assets.service";
import { increment } from "#lib/server/statistics/statistics.service";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import {
  feedAlternates,
  siteOrigin,
} from "#lib/shared/routes/site-metadata.helper";

import { DeskShell } from "./_components/layout/desk-shell.component";
import { RingCursor } from "./_components/layout/ring-cursor.component";
import { Playback } from "./_components/record-player/playback.component";

import "lenis/dist/lenis.css";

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

const VisitCounter = async () => {
  await connection();
  after(async () => {
    await increment("desk.visits").catch((error: unknown) =>
      console.error("Could not count visit.", error),
    );
  });
  return null;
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
    <>
      <Suspense fallback={null}>
        <VisitCounter />
      </Suspense>
      <RingCursor />
      <Suspense fallback={null}>
        <PublicPlayback />
      </Suspense>
      <Suspense fallback={null}>
        <DeskShell>{children}</DeskShell>
      </Suspense>
    </>
  );
}
