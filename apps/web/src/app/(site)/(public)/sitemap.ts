import type { MetadataRoute } from "next";

import { getSitemap } from "#app/_queries";

export default function sitemap(): Promise<MetadataRoute.Sitemap> {
  return getSitemap();
}
