"use client";

import { createContext, use, type ReactNode } from "react";

import type { SiteConfig } from "#modules/config";

const SiteContext = createContext<Promise<SiteConfig> | null>(null);

export const SiteProvider = ({
  site,
  children,
}: Readonly<{ site: Promise<SiteConfig>; children: ReactNode }>) => (
  <SiteContext value={site}>{children}</SiteContext>
);

export const useSite = () => {
  const site = use(SiteContext);
  if (!site) throw new Error("useSite requires SiteProvider");
  return use(site);
};
