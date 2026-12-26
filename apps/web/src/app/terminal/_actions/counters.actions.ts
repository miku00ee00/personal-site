"use server";

import { LIKES, VISITS } from "#modules/config";
import { incrementConfig, queryConfigs } from "#modules/config/config.service";

export const syncCounters = async (addedLikes = 0) => {
  if (addedLikes !== 0) {
    return { likes: await incrementConfig(LIKES, addedLikes) };
  }
  const values = await queryConfigs(LIKES, VISITS);
  return { likes: values[LIKES], visits: values[VISITS] };
};
