import { atom } from "jotai";

import { syncCounters } from "#terminal/actions/counters.actions";
import type { Statistics } from "#terminal/helpers/filesystem.type";

const refreshInterval = 60_000;

export const counterStateAtom = atom<
  Partial<Statistics> & {
    pending: number;
    loading: boolean;
    refreshAt: number;
  }
>({ pending: 0, loading: true, refreshAt: 0 });

export const countersAtom = atom(
  (get) => get(counterStateAtom),
  (get, set) => {
    const now = Date.now();
    const remaining = get(counterStateAtom).refreshAt - now;
    if (remaining > 0) return remaining;

    // Reserve the next minute before the request so remounts share this read.
    const refreshAt = now + refreshInterval;
    set(counterStateAtom, (prev) => ({ ...prev, refreshAt }));
    void syncCounters()
      .catch(() => null)
      .then((totals) => {
        if (get(counterStateAtom).refreshAt !== refreshAt) return;
        set(counterStateAtom, (prev) => ({
          ...prev,
          // A like may have been saved while this read was in flight.
          likes: totals ? Math.max(prev.likes ?? 0, totals.likes) : prev.likes,
          visits: totals?.visits ?? prev.visits,
          loading: false,
        }));
      });
    return refreshInterval;
  },
);

countersAtom.onMount = (refresh) => {
  let timer: ReturnType<typeof setTimeout>;
  const tick = () => {
    timer = setTimeout(tick, refresh());
  };
  tick();
  return () => clearTimeout(timer);
};
