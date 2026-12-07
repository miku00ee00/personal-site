import { useEffect, useEffectEvent, useState, useId } from "react";
import { toast } from "sonner";

import { fileUploadOptions } from "#lib/client/files/file-upload.service";
import { createUploadQueue } from "#lib/client/files/upload-queue.service";
import { createUploadTask } from "#lib/client/files/upload-task.service";
import type { UploadItem } from "#lib/client/files/upload.type";

import { showUploadToast } from "./upload-toast.component";

export function useFileUploads(onComplete: () => void) {
  const id = useId();
  const [items, setItems] = useState<readonly UploadItem[]>([]);
  const [expandedBatch, setExpandedBatch] = useState<number>();
  const [completions, setCompletions] = useState(0);
  const [queue] = useState(() =>
    createUploadQueue(
      (file) => createUploadTask(file, fileUploadOptions),
      (next, completed) => {
        setItems(next);
        if (completed) setCompletions((count) => count + 1);
      },
    ),
  );
  const refresh = useEffectEvent(onComplete);
  useEffect(() => {
    if (!completions) return;
    const timer = setTimeout(refresh, 250);
    return () => clearTimeout(timer);
  }, [completions]);
  useEffect(() => {
    if (!items.length) {
      toast.dismiss(id);
      return;
    }
    const batch = items[0].id;
    const expanded = expandedBatch === batch;
    showUploadToast(id, items, queue.change, expanded, () =>
      setExpandedBatch(expanded ? undefined : batch),
    );
  }, [items, id, queue, expandedBatch]);
  useEffect(
    () => () => {
      toast.dismiss(id);
      queue.change("remove");
    },
    [queue, id],
  );
  return queue.add;
}
