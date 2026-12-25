import { delay } from "es-toolkit";
import { atom } from "jotai";

import { queryCounters } from "#terminal/actions/file.actions";
import type { Directory } from "#terminal/helpers/files.helper";

export const selectedRowAtom = atom("");
export const scrollTopAtom = atom(0);
export const notesShownAtom = atom(50);

export const countersAtom = atom<{
  totals?: Directory["stats"];
  loading: boolean;
}>({ loading: true });

countersAtom.onMount = (update) => {
  let active = true;
  update((prev) => (prev.loading ? prev : { ...prev, loading: true }));
  void Promise.all([queryCounters().catch(() => null), delay(500)]).then(
    ([totals]) => {
      if (!active) return;
      update((prev) => ({
        totals: totals
          ? {
              likes: Math.max(prev.totals?.likes ?? 0, totals.likes),
              visits: totals.visits,
            }
          : prev.totals,
        loading: false,
      }));
    },
  );
  return () => {
    active = false;
  };
};
