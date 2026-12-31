"use server";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import { updateTag } from "next/cache";

import { requireAuth } from "#/services/auth/session.service";
import { DownloadError } from "#/services/download.service";
import { runApp } from "#modules/app.layer";
import { CACHE_TAGS } from "#modules/cache";

import {
  importAudioFromUrl,
  InvalidAudio,
} from "../_services/audio-import.service";

export const importAudio = async (url: string) =>
  requireAuth.pipe(
    Effect.andThen(
      importAudioFromUrl(url).pipe(
        Effect.match({
          onSuccess: () => updateTag(CACHE_TAGS.audio),
          onFailure: (error) => {
            if (Cause.isTimeoutError(error))
              return "Audio import timed out. Please try again.";
            if (error instanceof DownloadError || error instanceof InvalidAudio)
              return error.message;
            console.error("Audio import failed.", error);
            return "Audio import failed. Check the file or URL and try again.";
          },
        }),
      ),
    ),
    runApp,
  );
