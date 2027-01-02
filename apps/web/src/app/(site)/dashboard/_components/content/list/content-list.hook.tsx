import type { ComponentType } from "react";
import { startTransition, useEffect, useOptimistic, useRef } from "react";
import { toast } from "sonner";

import { useRequiredContext } from "#hooks/required-context.hook";
import { getWindow, onWindowEvent } from "#modules/browser";
import type {
  ContentSummary,
  Status,
  StatusChange,
} from "#modules/content/content.schema";
import { ModalContext } from "#site/components/ui/modal/modal.hook";

import type { EditorProps } from "../editor/content-editor.hook";
import { ContentActions } from "./content-actions.component";
type Change = { id: string; status: Status | "deleted"; saving: boolean };
const unchanged = new Map<string, Change>();

export function useContentList({
  Editor,
  subject,
  remove: deleteItem,
  setStatus,
}: {
  Editor: ComponentType<EditorProps>;
  subject: string;
  remove: (id: string) => Promise<void>;
  setStatus: (input: StatusChange) => Promise<boolean>;
}) {
  const { open, close } = useRequiredContext(ModalContext);
  const [changes, apply] = useOptimistic(unchanged, (current, change: Change) =>
    new Map(current).set(change.id, change),
  );
  const timers = useRef(new Map<string, (send: boolean) => void>());
  useEffect(() => {
    const queued = timers.current;
    const flush = () => queued.forEach((finish) => finish(true));
    const offPagehide = onWindowEvent("pagehide", flush);
    return () => {
      offPagehide();
      flush();
    };
  }, []);
  const edit = (id?: string) => {
    open(<Editor id={id} onClose={() => close()} />);
  };
  const remove = ({ id }: ContentSummary) => {
    if (
      !getWindow().confirm(
        `Delete this ${subject}? Uploaded files will remain in Files.`,
      )
    )
      return;
    startTransition(async () => {
      apply({ id, status: "deleted", saving: true });
      try {
        await deleteItem(id);
        toast.success("Content deleted.");
      } catch {
        toast.error("Could not delete content. Please try again.");
      }
    });
  };
  const setVisibility = (item: ContentSummary, status: Status) => {
    const { id } = item;
    const queue = timers.current;
    queue.get(id)?.(false);
    startTransition(async () => {
      apply({ id, status, saving: false });
      if (item.status === status) return;
      // Superseded transitions must settle without sending a stale status.
      const send = await new Promise<boolean>((resolve) => {
        const timer = setTimeout(() => finish(true), 500);
        const finish = (send: boolean) => {
          clearTimeout(timer);
          queue.delete(id);
          resolve(send);
        };
        queue.set(id, finish);
      });
      if (!send) return;
      startTransition(() => apply({ id, status, saving: true }));
      try {
        if (!(await setStatus({ id, status }))) {
          toast.error("This content no longer exists.");
          return;
        }
        toast.success("Visibility updated.");
      } catch {
        toast.error("Could not update visibility. Please try again.");
      }
    });
  };
  const visible = <Item extends ContentSummary>(items: readonly Item[]) =>
    items.filter((item) => changes.get(item.id)?.status !== "deleted");
  const visibility = (item: ContentSummary) => {
    const change = changes.get(item.id);
    return {
      value:
        change && change.status !== "deleted" ? change.status : item.status,
      disabled: change?.saving,
      onChange: (status: Status) => setVisibility(item, status),
    };
  };
  const pending = (item: ContentSummary) => changes.has(item.id);
  const actions = (item: ContentSummary) => (
    <ContentActions
      pending={pending(item)}
      onEdit={() => edit(item.id)}
      onDelete={() => remove(item)}
    />
  );
  return { pending, visible, visibility, edit, actions };
}
