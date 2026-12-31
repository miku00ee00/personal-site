"use server";

import * as Effect from "effect/Effect";
import { revalidatePath } from "next/cache";

import { requireAuth } from "#/services/auth/session.service";
import {
  filePathSchema,
  folderMarkerSchema,
  objectUploadSchema,
  type ObjectUpload,
} from "#dashboard/helpers/file.schema";
import { S3, runApp } from "#modules/app.layer";
import { ROUTES } from "#modules/routes/routes.const";

export const signObjectUpload = async (input: ObjectUpload) =>
  requireAuth.pipe(
    Effect.andThen(
      Effect.gen(function* () {
        const { path, size, type, metadata } = yield* Effect.try(() =>
          objectUploadSchema.parse(input),
        );
        const s3 = yield* S3;
        const upload = yield* s3.signUpload(path, size, type, metadata);
        return { ...upload, url: s3.getPublicUrl(path) };
      }),
    ),
    runApp,
  );

export const createFolder = async (folder: string) =>
  requireAuth.pipe(
    Effect.andThen(
      Effect.gen(function* () {
        const path = yield* Effect.try(() => folderMarkerSchema.parse(folder));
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
        const s3 = yield* S3;
        yield* s3.deleteObject(path);
        revalidatePath(ROUTES.DASHBOARD.FILES);
      }),
    ),
    runApp,
  );
