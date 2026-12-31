"use server";

import { cacheTag } from "next/cache";

import { incrementConfig, queryConfigs } from "#/services/config.service";
import { runApp } from "#modules/app.layer";
import { CACHE_TAGS } from "#modules/cache";
import { LIKES, VISITS } from "#modules/config";

const getCounters = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.config(LIKES), CACHE_TAGS.config(VISITS));
  const values = await queryConfigs(LIKES, VISITS).pipe(runApp);
  return { likes: values[LIKES], visits: values[VISITS] };
};

export const syncCounters = async (
  addedLikes = 0,
): Promise<{ likes: number; visits?: number }> => {
  if (addedLikes === 0) return getCounters();
  return { likes: await incrementConfig(LIKES, addedLikes).pipe(runApp) };
};
