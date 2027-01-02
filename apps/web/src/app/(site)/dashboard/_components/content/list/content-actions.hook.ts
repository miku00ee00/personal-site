import { startTransition, useEffect, useOptimistic, useRef } from "react";
import { toast } from "sonner";

import { getWindow, onWindowEvent } from "#modules/browser";
import type { Status, StatusChange } from "#modules/content/content.schema";

type Options = StatusChange & {
  subject: "post" | "thought";
  remove: (id: string) => Promise<void>;
  setStatus: (input: StatusChange) => Promise<boolean>;
};
type Change = { status: Status | "deleted"; saving: boolean };

export const useContentActions = ({
  id,
  status,
  subject,
  remove,
  setStatus,
}: Options) => {
  const [change, apply] = useOptimistic<Change | null>(null);
  const queued = useRef<((send: boolean) => void) | null>(null);
  useEffect(() => () => queued.current?.(true), []);

  const onDelete = () => {
    if (
      !getWindow().confirm(
        `Delete this ${subject}? Uploaded files will remain in Files.`,
      )
    )
      return;
    startTransition(async () => {
      apply({ status: "deleted", saving: true });
      try {
        await remove(id);
        toast.success("Content deleted.");
      } catch {
        toast.error("Could not delete content. Please try again.");
      }
    });
  };

  const onChange = (next: Status) => {
    queued.current?.(false);
    startTransition(async () => {
      apply({ status: next, saving: false });
      if (next === status) return;
      // Settle superseded transitions without writing an intermediate status.
      const send = await new Promise<boolean>((resolve) => {
        const finish = (send: boolean) => {
          clearTimeout(timer);
          unlisten();
          queued.current = null;
          resolve(send);
        };
        const flush = () => finish(true);
        const timer = setTimeout(flush, 500);
        const unlisten = onWindowEvent("pagehide", flush);
        queued.current = finish;
      });
      if (!send) return;
      startTransition(() => apply({ status: next, saving: true }));
      try {
        if (!(await setStatus({ id, status: next }))) {
          toast.error("This content no longer exists.");
          return;
        }
        toast.success("Visibility updated.");
      } catch {
        toast.error("Could not update visibility. Please try again.");
      }
    });
  };

  return {
    deleting: change?.status === "deleted",
    pending: change !== null,
    onDelete,
    visibility: {
      value: change && change.status !== "deleted" ? change.status : status,
      disabled: change?.saving,
      onChange,
    },
  };
};
