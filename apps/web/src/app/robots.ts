import type { MetadataRoute } from "next";

import { ROUTES } from "#lib/shared/routes/routes.const";
import { siteUrl } from "#lib/shared/routes/site-metadata.helper";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: "/dashboard",
    },
    sitemap: siteUrl(ROUTES.SITEMAP),
  };
}
