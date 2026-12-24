import dynamic from "next/dynamic";
import { useTransition } from "react";
import { toast } from "sonner";

import {
  deleteContent,
  setContentStatus,
} from "#lib/server/actions/content.actions";
import type {
  ContentKind,
  ContentSummary,
} from "#lib/shared/content/content.schema";
import Loading from "#site/components/ui/loading.component";
import { useModal } from "#site/components/ui/modal-provider.component";

import { contentLabels } from "./content.const";
const ContentEditor = dynamic(() => import("./content-editor.component"), {
  ssr: false,
  loading: () => <Loading />,
});
export function useContentList(kind: ContentKind) {
  const { open, close } = useModal();
  const [pending, startTransition] = useTransition();
  const subject = contentLabels[kind].singular;
  const edit = (id?: string) => {
    open(
      <ContentEditor
        kind={kind}
        id={id}
        onClose={() => close()}
        onSaved={() => close()}
      />,
    );
  };
  const mutate = (item: ContentSummary, remove: boolean) => {
    if (
      remove &&
      !confirm(
        `Delete this ${subject.toLowerCase()}? Uploaded files will remain in Files.`,
      )
    )
      return;
    startTransition(async () => {
      try {
        const target = { kind, id: item.id };
        if (remove) await deleteContent(target);
        else {
          const changed = await setContentStatus({
            ...target,
            status: item.status === "show" ? "hide" : "show",
          });
          if (!changed) {
            toast.error("This content no longer exists.");
            return;
          }
        }
        toast.success(remove ? "Content deleted." : "Visibility updated.");
      } catch {
        toast.error("The operation failed. Please try again.");
      }
    });
  };
  return { pending, edit, mutate };
}
