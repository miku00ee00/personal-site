import { isEqual } from "es-toolkit";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { getWindow, getDocument } from "#modules/browser";
import { siteSchema, type SiteConfig } from "#modules/config";

import { saveConfigs } from "../_actions/config.actions";
import { useAudioLibrary } from "./record/audio-library.hook";

export const useHomepageEditor = (initial: SiteConfig) => {
  const [snapshot, setSnapshot] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});
  const library = useAudioLibrary();
  const [pending, startTransition] = useTransition();
  const dirty = !isEqual(draft, snapshot);
  const busy = pending || library.busy;

  const update = (value: SiteConfig) => {
    if (pending) return;
    setDraft(value);
    setErrors({});
  };
  const discard = () => {
    if (
      busy ||
      !dirty ||
      !getWindow().confirm("Discard unsaved homepage changes?")
    )
      return;
    setDraft(snapshot);
    setErrors({});
  };
  const save = () => {
    if (busy || !dirty) return;
    const parsed = siteSchema.safeParse(draft);
    if (!parsed.success) {
      setErrors(
        Object.fromEntries(
          parsed.error.issues.map((issue) => [
            issue.path.join("."),
            issue.message,
          ]),
        ),
      );
      requestAnimationFrame(() =>
        getDocument()
          .querySelector<HTMLElement>('#homepage-editor [aria-invalid="true"]')
          ?.focus(),
      );
      toast.error("Check the highlighted fields before saving.");
      return;
    }
    setErrors({});
    startTransition(async () => {
      try {
        await saveConfigs({ site: parsed.data });
        setSnapshot(parsed.data);
        setDraft(parsed.data);
        toast.success("Homepage saved.");
      } catch {
        toast.error(
          "Could not save. Your changes are still here. Please try again.",
        );
      }
    });
  };
  return {
    draft,
    dirty,
    busy,
    pending,
    library,
    errors,
    update,
    discard,
    save,
  };
};
