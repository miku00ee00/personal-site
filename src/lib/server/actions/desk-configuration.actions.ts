"use server";
import { updateTag } from "next/cache";

import {
  deskConfigurationSchema,
  type DeskConfiguration,
} from "#lib/shared/desk/desk-configuration.schema";

import { areAudioReferencesReady } from "../audio/audio-assets.service";
import { withAuth } from "../auth/session.service";
import {
  deskConfigurationTag,
  saveDeskConfiguration,
} from "../desk/desk-configuration.service";

export const saveHomepage = withAuth(async (input: DeskConfiguration) => {
  const configuration = deskConfigurationSchema.parse(input);
  const ready = await areAudioReferencesReady(
    configuration.items.flatMap((item) =>
      item.type === "record"
        ? item.config.tracks.map((track) => track.assetId)
        : [],
    ),
  );
  if (!ready)
    return { error: "Wait until every selected recording is ready to play." };
  const saved = await saveDeskConfiguration(configuration);
  updateTag(deskConfigurationTag);
  return saved;
});
