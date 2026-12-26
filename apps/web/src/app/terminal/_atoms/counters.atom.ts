import { atom } from "jotai";

import { syncCounters } from "#terminal/actions/counters.actions";
import type { Statistics } from "#terminal/helpers/filesystem.type";

export const countersAtom = atom<
  Partial<Statistics> & {
    pending: number;
    loading: boolean;
  }
>({ pending: 0, loading: true });

countersAtom.onMount = (update) => {
  let active = true;
  update((prev) => (prev.loading ? prev : { ...prev, loading: true }));
  void syncCounters()
    .catch(() => null)
    .then((totals) => {
      if (!active) return;
      update((prev) => ({
        ...prev,
        // A like may have been saved while this read was in flight.
        likes: totals ? Math.max(prev.likes ?? 0, totals.likes) : prev.likes,
        visits: totals?.visits ?? prev.visits,
        loading: false,
      }));
    });
  return () => {
    active = false;
  };
};
