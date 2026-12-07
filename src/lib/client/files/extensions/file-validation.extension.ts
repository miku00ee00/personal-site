import { fileUploadSchema } from "#lib/shared/files/file.schema";

import { UploadRejectedError } from "../upload-task.service";
import type { UploadExtension } from "../upload.type";

export const fileValidation: UploadExtension = {
  label: "Checking file",
  process(file) {
    const result = fileUploadSchema.safeParse(file);
    if (!result.success)
      throw new UploadRejectedError(
        result.error.issues[0]?.message ?? "Invalid file.",
      );
    return file;
  },
};
