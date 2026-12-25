"use server";
import { randomUUID } from "node:crypto";

import { revalidatePath, updateTag } from "next/cache";

import { makeFilePath } from "#lib/shared/files/file.helper";
import { ROUTES } from "#lib/shared/routes/routes.const";

import { withAuth } from "../auth/session.service";
import { CACHE_TAGS } from "../cache/cache-tags.const";
import * as s3 from "../s3/s3.service";
const checkPath = (path: string) => {
  if (
    typeof path !== "string" ||
    !path ||
    path === "audio" ||
    path === "audio/" ||
    path.startsWith("/") ||
    path.includes("\\") ||
    path.includes("//") ||
    path.split("/").some((part) => part === "." || part === "..")
  )
    throw new Error("Invalid path.");
};
const checkUpload = (path: string) => {
  checkPath(path);
  if (path.startsWith("audio/"))
    throw new Error("Use the homepage audio importer.");
};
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
    checkUpload(path);
    const signedUrl = await s3.getSignedUploadUrl(path, size, type);
    return { signedUrl, type, url: s3.getPublicUrl(path) };
  },
);

export const createFolder = withAuth(async (path: string) => {
  checkUpload(path);
  await s3.putObject(path, new Uint8Array(0), { createOnly: true });
  revalidatePath(ROUTES.DASHBOARD.FILES);
});

export const deleteObject = withAuth(async (path: string) => {
  checkPath(path);
  if (path.startsWith("audio/")) {
    const [, id, file] = path.split("/");
    if (!file && path.endsWith("/"))
      return "Delete individual recording files first.";
    if (
      file === "metadata.json" &&
      ((await s3.headObject(`audio/${id}/spectrum.bin`)) ||
        (await s3.headObject(`audio/${id}/track.mp3`)) ||
        (await s3.headObject(`audio/${id}/track.wav`)) ||
        (await s3.headObject(`audio/${id}/description.vtt`)))
    )
      return "Delete the recording files before removing its metadata.";
    if (file && !(await s3.headObject(`audio/${id}/metadata.json`)))
      return "This recording may still be importing. Check the library before cleanup.";
    await s3.deleteObject(path);
    updateTag(CACHE_TAGS.audio);
  } else await s3.deleteObject(path);
  revalidatePath(ROUTES.DASHBOARD.FILES);
});
