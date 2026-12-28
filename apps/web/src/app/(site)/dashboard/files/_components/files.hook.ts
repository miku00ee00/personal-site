import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useTransition } from "react";
import { toast } from "sonner";

import { createFolder, deleteObject } from "#dashboard/actions/s3.actions";
import { uploadFile } from "#dashboard/browser/file-transfer.browser";
import { folderPrefix } from "#dashboard/helpers/file.helper";
import type { StoredFile } from "#dashboard/helpers/file.schema";
import { getWindow } from "#modules/browser";
import { ROUTES } from "#modules/routes/routes.const";

export const useFiles = (path: string, items: readonly StoredFile[]) => {
  const [visible, hide] = useOptimistic(items, (current, key: string) =>
    current.filter((file) => file.path !== key),
  );
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const create = (folder: string, done: () => void) => {
    startTransition(async () => {
      try {
        const folderPath = `${folderPrefix(path)}${folder}`;
        await createFolder(`${folderPath}/`);
        done();
        router.push(
          `${ROUTES.DASHBOARD.FILES}?${new URLSearchParams({ folder: folderPath })}`,
        );
      } catch {
        toast.error("Could not create the folder.");
      }
    });
  };
  const upload = (files: File[]) => {
    if (!files.length) return;
    startTransition(async () => {
      for (const file of files) {
        try {
          await uploadFile(file, path);
          toast.success(`Uploaded ${file.name}.`);
        } catch (error) {
          toast.error(
            error instanceof Error ? error.message : "Upload failed.",
          );
        }
      }
      router.refresh();
    });
  };
  const remove = (file: StoredFile) => {
    if (
      !getWindow().confirm(
        `Delete "${file.name}"? Content that uses this file will lose access to it.`,
      )
    )
      return;
    startTransition(async () => {
      hide(file.path);
      try {
        const error = await deleteObject(file.path);
        if (error) {
          toast.error(error);
          return;
        }
        toast.success("File deleted.");
      } catch {
        toast.error("Could not delete this file. Please try again.");
      }
    });
  };
  return { input, pending, create, remove, upload, visible };
};
