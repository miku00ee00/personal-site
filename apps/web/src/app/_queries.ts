import "server-only";
import { cacheTag } from "next/cache";

import { queryConfig } from "#/services/config.service";
import {
  queryFeed,
  queryLlms,
  querySitemap,
} from "#/services/public-files.service";
import { runApp } from "#modules/app.layer";
import { CACHE_TAGS } from "#modules/cache";
import { SITE } from "#modules/config";

export const getSite = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.config(SITE));
  return queryConfig(SITE).pipe(runApp);
};

export const getFeed = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.posts, CACHE_TAGS.config(SITE));
  return queryFeed.pipe(runApp);
};

export const getLlms = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.config(SITE));
  return queryLlms.pipe(runApp);
};

export const getSitemap = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.posts);
  return querySitemap.pipe(runApp);
};
