import { useEffect, useEffectEvent, useState } from "react";

import type { ReadableFile } from "#terminal/lib/files.helper";
import { readFile, type FileContent } from "#terminal/lib/public-file.browser";

export const useFileContent = (file?: ReadableFile) => {
  const [content, setContent] = useState<FileContent>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Directory updates can rebuild the same file while it is open.
  const key = file?.kind === "text" ? undefined : file?.key;
  const load = useEffectEvent(
    (signal: AbortSignal) => file && readFile(file, signal),
  );
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    const { signal } = controller;
    void load(signal)
      ?.then((value) => {
        if (!signal.aborted) setContent(value);
      })
      .catch(() => {
        if (!signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [key, attempt]);
  const retry = () => {
    setError(false);
    setAttempt((n) => n + 1);
  };
  return {
    content: file?.kind === "text" ? file.body : content,
    error,
    retry,
  };
};
