import { useEffect, useState } from "react";

import { readPublicFile } from "#terminal/browser/public-file.browser";
import type { PublicFile, TextFile } from "#terminal/helpers/files.helper";

export const useFileContent = (file?: TextFile | PublicFile) => {
  const [content, setContent] = useState<string>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const href = file?.kind === "public" ? file.href : undefined;
  useEffect(() => {
    if (!href) return;
    const controller = new AbortController();
    const { signal } = controller;
    void readPublicFile(href, signal)
      .then((value) => {
        if (!signal.aborted) setContent(value);
      })
      .catch(() => {
        if (!signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [href, attempt]);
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
