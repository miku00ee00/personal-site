import { signObjectUpload } from "#lib/server/actions/s3.actions";
import type { StoredFile } from "#lib/shared/files/file.schema";

import { compressImage } from "../images/image-compression.service";

const putSignedFile = async (file: File, url: string, type: string) => {
  const response = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": type, "If-None-Match": "*" },
    body: file,
    credentials: "omit",
  });
  if (!response.ok) throw new Error("Upload failed. Please try again.");
};

export const uploadFile = async (
  input: File,
  folder?: string,
): Promise<string> => {
  const file = await compressImage(input);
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
  const link = document.createElement("a");
  link.href = URL.createObjectURL(await response.blob());
  link.download = name;
  try {
    link.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
  }
};
