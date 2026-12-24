import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { uploadFile } from "#lib/client/files/file-transfer.browser";
import { importAudio } from "#lib/server/actions/audio.actions";
import { MAX_DOWNLOAD_BYTES } from "#lib/shared/files/file.schema";

export const useAudioLibrary = () => {
  const router = useRouter();
  const [busy, startTransition] = useTransition();

  const addRecording = (source: File | string) => {
    if (busy) return;
    if (typeof source !== "string" && source.size > MAX_DOWNLOAD_BYTES) {
      toast.error("Audio must be 50 MiB or smaller.");
      return;
    }
    const id = toast.loading(
      "Importing audio. Keep this page open until it finishes.",
    );
    startTransition(async () => {
      try {
        const url =
          typeof source === "string"
            ? source
            : await uploadFile(source, "audio");
        const error = await importAudio(url);
        if (error) {
          toast.error(error, { id });
          return;
        }
        router.refresh();
        toast.success(
          "Recording imported. Add it to your playlist, then save the homepage.",
          { id },
        );
      } catch {
        toast.error("Import failed. Please try again.", { id });
      }
    });
  };

  return { busy, addRecording };
};
