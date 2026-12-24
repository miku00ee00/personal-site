import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { uploadFile } from "#lib/client/files/file-transfer.browser";
import { importAudio } from "#lib/server/actions/audio.actions";
import { MAX_DOWNLOAD_BYTES } from "#lib/shared/files/file.schema";

export const useAudioLibrary = () => {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [notice, setNotice] = useState("");

  const addRecording = (source: File | string) => {
    if (busy) return;
    if (typeof source !== "string" && source.size > MAX_DOWNLOAD_BYTES) {
      setNotice("Audio must be 50 MiB or smaller.");
      return;
    }
    setNotice("");
    startTransition(async () => {
      try {
        const url =
          typeof source === "string"
            ? source
            : await uploadFile(source, "audio");
        const error = await importAudio(url);
        if (error) {
          setNotice(error);
          return;
        }
        router.refresh();
        setNotice(
          "Recording imported. Add it to your playlist, then save the homepage.",
        );
      } catch {
        setNotice("Import failed. Please try again.");
      }
    });
  };

  return { busy, notice, addRecording };
};
