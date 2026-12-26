import type { MetadataRoute } from "next";

import { querySitemap } from "#modules/content/public-files.service";

export default function sitemap(): Promise<MetadataRoute.Sitemap> {
  return querySitemap();
}
