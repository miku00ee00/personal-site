import { signObjectUpload } from "#dashboard/actions/s3.actions";
import { makeFilePath } from "#dashboard/helpers/file.helper";
import type { ObjectUpload, StoredFile } from "#dashboard/helpers/file.schema";
import { getDocument } from "#modules/browser";

import { compressImage } from "./image-compression.browser";

export class UploadError extends Error {}

export const uploadObject = async (
  file: Blob,
  options: Omit<ObjectUpload, "size">,
) => {
  const { signedUrl, headers, url } = await signObjectUpload({
    ...options,
    size: file.size,
  });
  const response = await fetch(signedUrl, {
    method: "PUT",
    headers,
    body: file,
    credentials: "omit",
  });
  if (!response.ok) throw new UploadError("Upload failed. Please try again.");
  return url;
};

const uploadPreparedFile = (file: File, folder?: string) =>
  uploadObject(file, {
    path: makeFilePath(crypto.randomUUID(), file.name, folder),
    type: file.type || "application/octet-stream",
  });

export const uploadFile = async (input: File, folder?: string) =>
  uploadPreparedFile(await compressImage(input), folder);

export const uploadBlockFile = async (input: File) => {
  const file = await compressImage(input);
  if (!file.type.startsWith("image/")) return uploadPreparedFile(file);

  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
    const url = await uploadPreparedFile(file);
    return {
      props: {
        url,
        name: input.name,
        intrinsicWidth: image.naturalWidth,
        intrinsicHeight: image.naturalHeight,
      },
    };
  } finally {
    URL.revokeObjectURL(image.src);
  }
};

// Browsers ignore the download attribute on cross-origin object URLs.
export const downloadFile = async ({
  url,
  name,
}: Pick<StoredFile, "url" | "name">) => {
  const response = await fetch(url, { credentials: "omit" });
  if (!response.ok) throw new Error("Download failed.");
  const link = getDocument().createElement("a");
  link.href = URL.createObjectURL(await response.blob());
  link.download = name;
  try {
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
  }
};
