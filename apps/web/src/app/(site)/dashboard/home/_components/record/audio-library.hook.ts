import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { UploadError } from "#dashboard/browser/file-transfer.browser";

import { importRecording } from "./audio-import.browser";

export const useAudioLibrary = () => {
  const router = useRouter();
  const [busy, startTransition] = useTransition();

  const addRecording = (source: File | string) => {
    if (busy) return;
    const id = toast.loading(
      "Importing audio. Keep this page open until it finishes.",
    );
    startTransition(async () => {
      try {
        await importRecording(source);
        router.refresh();
        toast.success("Recording imported and published.", { id });
      } catch (error) {
        toast.error(
          error instanceof UploadError
            ? error.message
            : "Import failed. Check the library before retrying.",
          { id },
        );
      }
    });
  };

  return { busy, addRecording };
};
