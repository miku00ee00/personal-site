import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { PublicServices } from "#components/public-services.component";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import {
  feedAlternates,
  siteOrigin,
} from "#lib/shared/routes/site-metadata.helper";

import { DeskShell } from "./_components/layout/desk-shell.component";
import { RingCursor } from "./_components/layout/ring-cursor.component";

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

export default function SiteLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <PublicServices />
      <RingCursor />
      <Suspense fallback={null}>
        <DeskShell>{children}</DeskShell>
      </Suspense>
    </>
  );
}
