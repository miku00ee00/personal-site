import { isEqual } from "es-toolkit";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { saveHomepage } from "#lib/server/actions/desk-configuration.actions";
import {
  deskConfigurationSchema,
  type DeskConfiguration,
  type DeskItem,
} from "#lib/shared/desk/desk-configuration.schema";

import { useDashboardNavigation } from "../../layout/dashboard-navigation.component";
import { useAudioLibrary } from "./audio-library.hook";

export const useHomepageEditor = (initial: DeskConfiguration) => {
  const [snapshot, setSnapshot] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Readonly<Record<string, string>>>({});
  const library = useAudioLibrary();
  const [pending, startTransition] = useTransition();
  const [revision, setRevision] = useState(0);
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

  const update = (item: DeskItem) => {
    if (pending) return;
    acceptedNavigation.current = false;
    setDraft((previous) => ({
      items: previous.items.map((current) =>
        current.id === item.id ? item : current,
      ),
    }));
    setError("");
    setErrors({});
  };
  const discard = () => {
    if (busy || !dirty || !window.confirm("Discard unsaved homepage changes?"))
      return;
    setDraft(snapshot);
    setError("");
    setErrors({});
    setRevision((previous) => previous + 1);
  };
  const save = () => {
    if (busy || !dirty) return;
    const parsed = deskConfigurationSchema.safeParse(draft);
    if (!parsed.success) {
      setErrors(
        Object.fromEntries(
          parsed.error.issues.map((issue) => [
            issue.path.join("."),
            issue.message,
          ]),
        ),
      );
      setError("Check the highlighted fields before saving.");
      return;
    }
    setError("");
    setErrors({});
    startTransition(async () => {
      try {
        const result = await saveHomepage(parsed.data);
        if ("error" in result) {
          setError(result.error);
          return;
        }
        setSnapshot(result);
        setDraft(result);
        toast.success("Homepage saved.");
      } catch {
        setError(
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
    revision,
    error,
    errors,
    update,
    discard,
    save,
  };
};
