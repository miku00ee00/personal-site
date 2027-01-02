"use client";

import { createContext } from "react";

import type { SiteConfig } from "#modules/config";

export const SiteContext = createContext<SiteConfig | null>(null);
SiteContext.displayName = "SiteContext";
