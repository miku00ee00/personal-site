import { debounce } from "es-toolkit";
import { useAtom } from "jotai";
import { startTransition, useMemo, useOptimistic } from "react";
import { toast } from "sonner";

import { like } from "#lib/server/actions/visitor.actions";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { countersAtom } from "#terminal/atoms/tree.atom";
import type { Directory } from "#terminal/helpers/files.helper";

const createLikeBatch = (send: (amount: number) => Promise<void>) => {
  let amount = 0;
  let batch = Promise.withResolvers<void>();
  const save = debounce(() => {
    batch.resolve(send(amount));
    amount = 0;
    batch = Promise.withResolvers<void>();
  }, 500);

  return () => {
    amount++;
    save();
    // Every optimistic click waits for the same request.
    return batch.promise;
  };
};

export const useCounters = (snapshot: Directory["stats"]) => {
  const [{ totals, loading }, setCounters] = useAtom(countersAtom);
  const { likes: total, visits } = totals ?? snapshot;
  const [likes, increment] = useOptimistic(
    total,
    (count, amount: number) => count + amount,
  );
  const queueLike = useMemo(
    () =>
      createLikeBatch(async (amount) => {
        try {
          const saved = await like(amount);
          startTransition(() =>
            setCounters((prev) => ({
              ...prev,
              totals: { ...(prev.totals ?? snapshot), likes: saved },
            })),
          );
        } catch {
          // React can keep this transition open for a later batch.
          startTransition(() => increment(-amount));
          toast.error(defaultDictionary.desk.likeFailed, { id: "like" });
        }
      }),
    [increment, setCounters, snapshot],
  );

  const addLike = () =>
    startTransition(async () => {
      increment(1);
      toast("♥ Thanks for the love!", { id: "like" });
      await queueLike();
    });
  return { counters: { likes, visits }, loading, addLike };
};
