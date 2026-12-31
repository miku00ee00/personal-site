"use server";
import { randomUUID } from "node:crypto";

import * as Effect from "effect/Effect";
import { revalidatePath, updateTag } from "next/cache";

import { requireAuth } from "#/services/auth/session.service";
import { makeFilePath } from "#dashboard/helpers/file.helper";
import {
  filePathSchema,
  folderMarkerSchema,
} from "#dashboard/helpers/file.schema";
import { S3, runApp } from "#modules/app.layer";
import { CACHE_TAGS } from "#modules/cache";
import { ROUTES } from "#modules/routes/routes.const";

const checkUpload = (path: string) =>
  path === "audio" || path.startsWith("audio/")
    ? Effect.fail(new Error("Use the homepage audio importer."))
    : Effect.void;

export const signObjectUpload = async (input: {
  name: string;
  size: number;
  folder?: string;
  type?: string;
}) =>
  requireAuth.pipe(
    Effect.andThen(
      Effect.gen(function* () {
        const {
          name,
          size,
          folder = "",
          type = "application/octet-stream",
        } = input;
        const path = yield* Effect.try(() =>
          filePathSchema.parse(makeFilePath(randomUUID(), name, folder)),
        );
        yield* checkUpload(path);

        const s3 = yield* S3;
        const signedUrl = yield* s3.getSignedUploadUrl(path, size, type);
        return { signedUrl, type, url: s3.getPublicUrl(path) };
      }),
    ),
    runApp,
  );

export const createFolder = async (folder: string) =>
  requireAuth.pipe(
    Effect.andThen(
      Effect.gen(function* () {
        const path = yield* Effect.try(() => folderMarkerSchema.parse(folder));
        yield* checkUpload(path);
        const s3 = yield* S3;
        yield* s3.putObject(path, new Uint8Array(0), { createOnly: true });
        revalidatePath(ROUTES.DASHBOARD.FILES);
      }),
    ),
    runApp,
  );

export const deleteObject = async (path: string) =>
  requireAuth.pipe(
    Effect.andThen(
      Effect.gen(function* () {
        yield* Effect.try(() => filePathSchema.parse(path));
        if (path === "audio")
          return yield* Effect.fail(new Error("Invalid path."));
        const s3 = yield* S3;
        if (path.startsWith("audio/")) {
          const [, id, file] = path.split("/");

          if (
            file === "metadata.json" &&
            ((yield* s3.headObject(`audio/${id}/spectrum.bin`)) ||
              (yield* s3.headObject(`audio/${id}/track.mp3`)) ||
              (yield* s3.headObject(`audio/${id}/track.wav`)) ||
              (yield* s3.headObject(`audio/${id}/description.vtt`)))
          )
            return "Delete the recording files before removing its metadata.";
          if (file && !(yield* s3.headObject(`audio/${id}/metadata.json`)))
            return "This recording may still be importing. Check the library before cleanup.";
        }
        yield* s3.deleteObject(path);

        if (path.startsWith("audio/")) updateTag(CACHE_TAGS.audio);
        revalidatePath(ROUTES.DASHBOARD.FILES);
      }),
    ),
    runApp,
  );
