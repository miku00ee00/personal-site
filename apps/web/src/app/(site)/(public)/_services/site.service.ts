import "server-only";
import { cacheTag } from "next/cache";

import { CACHE_TAGS } from "#modules/cache";
import { SITE } from "#modules/config";
import { queryConfig } from "#modules/config/config.service";

export const querySiteSummary = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.config(SITE));
  const { title, publicDescription, name } = await queryConfig(SITE);
  return { title, publicDescription, name };
};
