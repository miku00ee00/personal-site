import { useRouter } from "next/navigation";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useTransition,
} from "react";
import { toast } from "sonner";

import { getDocument, onDocumentEvent } from "#modules/browser";
import type { ContentInput } from "#modules/content/content.schema";

import { withImageSizes } from "./image-sizes.browser";

export type EditorProps = Readonly<{
  title: string;
  listHref: string;
  initial: ContentInput;
  saveAction: (input: ContentInput) => Promise<{ error?: string; id?: string }>;
}>;

export const useContentEditor = ({
  initial,
  listHref,
  saveAction,
}: EditorProps) => {
  const router = useRouter();
  const [draft, setDraft] = useState<ContentInput | null>(null);
  const form = draft ?? initial;
  const [error, setError] = useState("");
  const fields = useRef<HTMLDivElement>(null);
  const [uploads, setUploads] = useState(0);
  const [pending, startTransition] = useTransition();
  const busy = pending || uploads > 0;
  const close = () => {
    if (!busy) router.replace(listHref);
  };
  const escape = useEffectEvent(close);
  useEffect(
    () =>
      onDocumentEvent("keydown", (event) => {
        if (
          event.key !== "Escape" ||
          event.defaultPrevented ||
          getDocument().querySelector("dialog:modal")
        )
          return;
        event.preventDefault();
        escape();
      }),
    [],
  );

  const update = (patch: Partial<ContentInput>) =>
    setDraft((previous) => ({ ...(previous ?? initial), ...patch }));
  const changeUploads = (delta: number) =>
    setUploads((previous) => Math.max(0, previous + delta));
  const save = () => {
    if (busy) return;
    setError("");
    startTransition(async () => {
      try {
        const content = await withImageSizes(form.content, fields.current);
        const result = await saveAction({ ...form, content });
        if (result.error) {
          setError(result.error);
          return;
        }
        if (!result.id) {
          toast.error("This content no longer exists.");
          return;
        }
        toast.success("Content saved.");
        router.replace(listHref);
      } catch {
        toast.error(
          "Could not save. Your changes are still here. Please try again.",
        );
      }
    });
  };
  return {
    form,
    fields,
    error,
    uploads,
    changeUploads,
    pending,
    update,
    save,
    close,
  };
};
