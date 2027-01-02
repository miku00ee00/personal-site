import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { getSite } from "#app/_queries";
import { PublicServices } from "#components/public-services.component";
import {
  feedAlternates,
  siteOrigin,
} from "#modules/routes/site-metadata.helper";
import { SiteContext } from "#site/components/site-context.const";

import { RingCursor } from "./_components/layout/ring-cursor.component";
import { PageTransition } from "./_components/page-transition/page-transition.component";
import { PublicShell } from "./layout.client";

import "lenis/dist/lenis.css";

export const generateMetadata = async (): Promise<Metadata> => {
  const site = await getSite();
  return {
    metadataBase: new URL(siteOrigin),
    title: site.title,
    description: site.publicDescription,
    alternates: feedAlternates,
  };
};

// A history traversal can paint the server HTML before React takes over.
const detectHistoryRestore = `if (performance.getEntriesByType("navigation")[0]?.type === "back_forward") {
  document.documentElement.setAttribute("data-history-restore", "");
}`;

const Providers = async ({ children }: Readonly<{ children: ReactNode }>) => (
  <SiteContext value={await getSite()}>{children}</SiteContext>
);

export default function SiteLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: detectHistoryRestore }} />
      <PublicServices />
      <RingCursor />
      <Suspense fallback={null}>
        <Providers>
          <PageTransition>
            <PublicShell>{children}</PublicShell>
          </PageTransition>
        </Providers>
      </Suspense>
    </>
  );
}
