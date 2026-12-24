import {
  checkFileUpload,
  createFileUpload,
} from "#lib/server/files/files.actions";
import { FILE_BUCKET } from "#lib/shared/files/file.schema";

import type { UploadTarget } from "./upload.type";

export async function prepareFileUpload(file: File): Promise<UploadTarget> {
  const result = await createFileUpload({
    name: file.name,
    type: file.type,
    size: file.size,
  });
  if (!result.ok) throw new Error(result.error);
  const { path, token, url, endpoint } = result.data;
  return {
    endpoint,
    chunkSize: 6 * 1024 * 1024,
    headers: { "x-signature": token },
    metadata: {
      bucketName: FILE_BUCKET,
      objectName: path,
      contentType: file.type || "application/octet-stream",
      metadata: JSON.stringify({ originalName: file.name }),
    },
    url,
    async exists() {
      const check = await checkFileUpload(path);
      if (!check.ok) throw new Error(check.error);
      return check.data;
    },
  };
}
