import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import { toast } from "sonner";

import { deleteFile } from "#lib/server/files/files.actions";
import type { StoredFile } from "#lib/shared/files/file.schema";

import { useFileUploads } from "./file-uploads.hook";

export function useFiles() {
  const router = useRouter();
  const upload = useFileUploads(() => router.refresh());
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const remove = (file: StoredFile) => {
    if (
      !confirm(
        `Delete "${file.name}"? Content that uses this file will lose access to it.`,
      )
    )
      return;
    startTransition(async () => {
      try {
        const result = await deleteFile(file.path);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success("File deleted.");
        router.refresh();
      } catch {
        toast.error("Could not delete this file. Please try again.");
      }
    });
  };
  return { input, pending, remove, upload };
}
