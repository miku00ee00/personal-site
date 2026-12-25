import { debounce } from "es-toolkit";
import { useAtom } from "jotai";
import { useMemo } from "react";
import { toast } from "sonner";

import { like } from "#lib/server/actions/visitor.actions";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { countersAtom } from "#terminal/atoms/counters.atom";
import type { Directory } from "#terminal/helpers/files.helper";

export const useCounters = (snapshot: Directory["stats"]) => {
  const [state, update] = useAtom(countersAtom);
  const addLike = useMemo(() => {
    let queued = 0;
    const save = debounce(async () => {
      const amount = queued;
      queued = 0;
      const saved = await like(amount).catch(() => {
        toast.error(defaultDictionary.desk.likeFailed, { id: "like" });
      });
      update((prev) => ({
        ...prev,
        likes:
          saved === undefined ? prev.likes : Math.max(prev.likes ?? 0, saved),
        pending: prev.pending - amount,
      }));
    }, 500);

    return () => {
      queued++;
      update((prev) => ({ ...prev, pending: prev.pending + 1 }));
      toast("♥ Thanks for the love!", { id: "like" });
      save();
    };
  }, [update]);

  return {
    likes: (state.likes ?? snapshot.likes) + state.pending,
    visits: state.visits ?? snapshot.visits,
    loading: state.loading,
    addLike,
  };
};
