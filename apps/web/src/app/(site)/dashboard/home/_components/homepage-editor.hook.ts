import { isEqual } from "es-toolkit";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { saveConfigs } from "#lib/server/actions/config.actions";
import { siteSchema, type SiteConfig } from "#lib/shared/config";

import { useDashboardNavigation } from "../../_hooks/dashboard-navigation.hook";
import { useAudioLibrary } from "./audio-library.hook";

export const useHomepageEditor = (initial: SiteConfig) => {
  const [snapshot, setSnapshot] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});
  const library = useAudioLibrary();
  const [pending, startTransition] = useTransition();
  const { registerGuard } = useDashboardNavigation();
  const acceptedNavigation = useRef(false);
  const dirty = !isEqual(draft, snapshot);
  const busy = pending || library.busy;

  useEffect(
    () =>
      registerGuard(() => {
        if (busy) return false;
        const allowed =
          !dirty || window.confirm("Discard unsaved homepage changes?");
        acceptedNavigation.current = allowed;
        return allowed;
      }),
    [busy, dirty, registerGuard],
  );
  useEffect(() => {
    if (!dirty && !busy) return;
    const prevent = (event: BeforeUnloadEvent) => {
      if (acceptedNavigation.current) {
        acceptedNavigation.current = false;
        return;
      }
      event.preventDefault();
    };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [busy, dirty]);

  const update = (value: SiteConfig) => {
    if (pending) return;
    acceptedNavigation.current = false;
    setDraft(value);
    setErrors({});
  };
  const discard = () => {
    if (busy || !dirty || !window.confirm("Discard unsaved homepage changes?"))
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
        document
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
