import { imageCompression } from "../images/image-compression.extension";
import { fileValidation } from "./extensions/file-validation.extension";
import { prepareFileUpload } from "./supabase-upload.service";
import { createUploadTask } from "./upload-task.service";
import type { UploadOptions } from "./upload.type";

export const fileUploadOptions: UploadOptions = {
  prepare: prepareFileUpload,
  extensions: [fileValidation, imageCompression],
};

export function uploadFile(file: File): Promise<string> {
  return createUploadTask(file, fileUploadOptions).start();
}
