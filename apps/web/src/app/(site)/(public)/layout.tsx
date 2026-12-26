import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";

import { PublicServices } from "#components/public-services.component";
import {
  feedAlternates,
  siteOrigin,
} from "#modules/routes/site-metadata.helper";

import { RingCursor } from "./_components/layout/ring-cursor.component";
import { PageTransition } from "./_components/page-transition/page-transition.component";
import { querySiteSummary } from "./_services/site.service";
import { PublicShell } from "./layout.client";

import "lenis/dist/lenis.css";

export const generateMetadata = async (): Promise<Metadata> => {
  const site = await querySiteSummary();
  return {
    metadataBase: new URL(siteOrigin),
    title: {
      default: site.title,
      template: `${site.title} - %s`,
    },
    description: site.publicDescription,
    alternates: feedAlternates,
  };
};

// A history traversal can paint the server HTML before React takes over.
const detectHistoryRestore = `if (performance.getEntriesByType("navigation")[0]?.type === "back_forward") {
  document.documentElement.setAttribute("data-history-restore", "");
}`;

export default async function SiteLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const site = await querySiteSummary();
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: detectHistoryRestore }} />
      <PublicServices />
      <RingCursor />
      <Suspense fallback={null}>
        <PageTransition title={site.title}>
          <PublicShell author={site.name}>{children}</PublicShell>
        </PageTransition>
      </Suspense>
    </>
  );
}
