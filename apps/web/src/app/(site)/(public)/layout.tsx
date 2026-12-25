import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { PublicServices } from "#components/public-services.component";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import {
  feedAlternates,
  siteOrigin,
} from "#lib/shared/routes/site-metadata.helper";

import { PublicShell } from "./_components/layout/public-shell.component";
import { RingCursor } from "./_components/layout/ring-cursor.component";
import { PageTransition } from "./_components/page-transition/page-transition.component";

import "lenis/dist/lenis.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: {
    default: defaultDictionary.meta.siteTitle,
    template: "The Little Nest - %s",
  },
  description: defaultDictionary.meta.publicDescription,
  alternates: feedAlternates,
};

// A history traversal can paint the server HTML before React takes over.
const detectHistoryRestore = `if (performance.getEntriesByType("navigation")[0]?.type === "back_forward") {
  document.documentElement.setAttribute("data-history-restore", "");
}`;

export default function SiteLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: detectHistoryRestore }} />
      <PublicServices />
      <RingCursor />
      <Suspense fallback={null}>
        <PageTransition>
          <PublicShell>{children}</PublicShell>
        </PageTransition>
      </Suspense>
    </>
  );
}
