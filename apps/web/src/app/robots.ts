import type { MetadataRoute } from "next";

import { robots } from "#lib/shared/routes/site-metadata.helper";

export default function robotsFile(): MetadataRoute.Robots {
  return robots;
}
