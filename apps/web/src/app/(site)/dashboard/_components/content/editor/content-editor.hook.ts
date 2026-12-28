import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import type { ContentInput } from "#modules/content/content.schema";

import { withImageSizes } from "./image-sizes.browser";

type EditorState =
  | { type: "loading" }
  | { type: "error"; message: string }
  | { type: "ready"; form: ContentInput };
export type EditorProps = { id?: string; onClose: () => void };
export function useContentEditor({
  id,
  create,
  query,
  save: saveForm,
  onSaved,
}: {
  id?: string;
  create: () => ContentInput;
  query: (id: string) => Promise<ContentInput | undefined>;
  save: (input: ContentInput) => Promise<{ error?: string; id?: string }>;
  onSaved: () => void;
}) {
  const [state, setState] = useState<EditorState>({ type: "loading" });
  const [error, setError] = useState("");
  const fields = useRef<HTMLDivElement>(null);
  const [uploads, setUploads] = useState(0);
  const [pending, startTransition] = useTransition();
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setState({ type: "loading" });
    const load = async () => {
      if (!id) {
        setState({
          type: "ready",
          form: create(),
        });
        return;
      }
      try {
        const form = await query(id);
        if (!active) return;
        setState(
          form
            ? { type: "ready", form }
            : { type: "error", message: "This content no longer exists." },
        );
      } catch {
        if (active)
          setState({
            type: "error",
            message: "Could not load content. Please try again.",
          });
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [create, query, id, retry]);
  const update = useCallback(
    (patch: Partial<ContentInput>) =>
      setState((previous) =>
        previous.type === "ready"
          ? { type: "ready", form: { ...previous.form, ...patch } }
          : previous,
      ),
    [],
  );
  const changeUploads = useCallback(
    (delta: number) => setUploads((previous) => Math.max(0, previous + delta)),
    [],
  );
  const save = () => {
    if (state.type !== "ready" || uploads || pending) return;
    setError("");
    startTransition(async () => {
      try {
        const content = await withImageSizes(
          state.form.content,
          fields.current,
        );
        const result = await saveForm({ ...state.form, content });
        if (result.error) {
          setError(result.error);
          return;
        }
        if (!result.id) {
          toast.error("This content no longer exists.");
          return;
        }
        toast.success("Content saved.");
        onSaved();
      } catch {
        toast.error(
          "Could not save. Your changes are still here. Please try again.",
        );
      }
    });
  };
  return {
    state,
    fields,
    error,
    uploads,
    changeUploads,
    pending,
    update,
    save,
    retry: () => setRetry((value) => value + 1),
  };
}
