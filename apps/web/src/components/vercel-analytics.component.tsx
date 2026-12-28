"use client";

import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { usePathname } from "next/navigation";

import { getWindow } from "#modules/browser";
import { ROUTES } from "#modules/routes/routes.const";

const isDashboard = (path: string) =>
  path === ROUTES.DASHBOARD_ROOT ||
  path.startsWith(`${ROUTES.DASHBOARD_ROOT}/`);

// Scripts injected on /auth survive client-side navigation after sign-in.
const beforeSend = <T extends { url: string }>(event: T) =>
  isDashboard(new URL(event.url, getWindow().location.origin).pathname)
    ? null
    : event;

export const VercelAnalytics = () => {
  const pathname = usePathname();
  if (isDashboard(pathname)) return null;

  return (
    <>
      <Analytics beforeSend={beforeSend} />
      <SpeedInsights beforeSend={beforeSend} />
    </>
  );
};
