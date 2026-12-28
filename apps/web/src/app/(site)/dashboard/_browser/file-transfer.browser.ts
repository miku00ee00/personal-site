import { signObjectUpload } from "#dashboard/actions/s3.actions";
import type { StoredFile } from "#dashboard/helpers/file.schema";
import { getDocument } from "#modules/browser";

import { compressImage } from "./image-compression.browser";

const putSignedFile = async (file: File, url: string, type: string) => {
  const response = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": type, "If-None-Match": "*" },
    body: file,
    credentials: "omit",
  });
  if (!response.ok) throw new Error("Upload failed. Please try again.");
};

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

const uploadPreparedFile = async (file: File, folder?: string) => {
  const { signedUrl, type, url } = await signObjectUpload({
    folder,
    name: file.name,
    size: file.size,
    type: file.type,
  });
  await putSignedFile(file, signedUrl, type);
  return url;
};

// Browsers ignore the download attribute on cross-origin object URLs.
export const downloadFile = async ({ url, name }: StoredFile) => {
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
