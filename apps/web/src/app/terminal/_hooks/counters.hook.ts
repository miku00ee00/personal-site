import { debounce } from "es-toolkit";
import { useAtomValue, useSetAtom } from "jotai";
import { useMemo } from "react";
import { toast } from "sonner";

import { defaultDictionary } from "#modules/dictionary";
import { syncCounters } from "#terminal/actions/counters.actions";
import { countersAtom, counterStateAtom } from "#terminal/atoms/counters.atom";
import type { Statistics } from "#terminal/helpers/filesystem.type";

export const useCounters = (snapshot: Statistics) => {
  const state = useAtomValue(countersAtom);
  const update = useSetAtom(counterStateAtom);
  const addLike = useMemo(() => {
    let queued = 0;
    const save = debounce(async () => {
      const amount = queued;
      queued = 0;
      const saved = await syncCounters(amount).catch(() => {
        toast.error(defaultDictionary.desk.likeFailed, { id: "like" });
      });
      update((prev) => ({
        ...prev,
        likes: saved ? Math.max(prev.likes ?? 0, saved.likes) : prev.likes,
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
