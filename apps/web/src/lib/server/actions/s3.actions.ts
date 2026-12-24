"use server";
import { randomUUID } from "node:crypto";

import { revalidatePath } from "next/cache";

import { makeFilePath } from "#lib/shared/files/file.helper";
import { ROUTES } from "#lib/shared/routes/routes.const";

import { withAuth } from "../auth/session.service";
import * as s3 from "../s3/s3.service";

export const signObjectUpload = withAuth(
  async (input: {
    name: string;
    size: number;
    folder?: string;
    type?: string;
  }) => {
    const {
      name,
      size,
      folder = "",
      type = "application/octet-stream",
    } = input;
    const path = makeFilePath(randomUUID(), name, folder);
    const signedUrl = await s3.getSignedUploadUrl(path, size, type);
    return { signedUrl, type, url: s3.getPublicUrl(path) };
  },
);

export const createFolder = withAuth(async (path: string) => {
  await s3.putObject(path, new Uint8Array(0), { createOnly: true });
  revalidatePath(ROUTES.DASHBOARD.FILES);
});

export const deleteObject = withAuth(async (path: string) => {
  await s3.deleteObject(path);
  revalidatePath(ROUTES.DASHBOARD.FILES);
});
