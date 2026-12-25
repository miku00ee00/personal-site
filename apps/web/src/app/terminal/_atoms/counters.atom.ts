import { atom } from "jotai";

import { queryCounters } from "#terminal/actions/file.actions";

export const countersAtom = atom<{
  likes?: number;
  visits?: number;
  pending: number;
  loading: boolean;
}>({ pending: 0, loading: true });

countersAtom.onMount = (update) => {
  let active = true;
  update((prev) => (prev.loading ? prev : { ...prev, loading: true }));
  void queryCounters()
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
