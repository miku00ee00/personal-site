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
  const { path, token, url } = result.data;
  const endpoint = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!);
  endpoint.hostname = endpoint.hostname.replace(
    /^([a-z0-9-]+)\.supabase\.co$/,
    "$1.storage.supabase.co",
  );
  endpoint.pathname = `${endpoint.pathname.replace(/\/$/, "")}/storage/v1/upload/resumable/sign`;
  return {
    endpoint: endpoint.href,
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
