import "server-only";
import { cacheTag } from "next/cache";

import { CACHE_TAGS } from "#lib/server/cache/cache-tags.const";
import { queryConfig } from "#lib/server/config/config.service";
import { SITE } from "#lib/shared/config";

export const querySiteSummary = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.config(SITE));
  const { title, publicDescription, name } = await queryConfig(SITE);
  return { title, publicDescription, name };
};
