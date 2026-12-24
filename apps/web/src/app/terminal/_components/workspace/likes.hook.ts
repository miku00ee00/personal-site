import { debounce } from "es-toolkit";
import { startTransition, useMemo, useOptimistic, useState } from "react";
import { toast } from "sonner";

import { like } from "#lib/server/actions/visitor.actions";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";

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

export const useLikes = (initial: number) => {
  const [total, setTotal] = useState(initial);
  const [likes, increment] = useOptimistic(
    Math.max(initial, total),
    (count, amount: number) => count + amount,
  );
  const queueLike = useMemo(
    () =>
      createLikeBatch(async (amount) => {
        try {
          const saved = await like(amount);
          startTransition(() => setTotal(saved));
        } catch {
          // React can keep this transition open for a later batch.
          startTransition(() => increment(-amount));
          toast.error(defaultDictionary.desk.likeFailed, { id: "like" });
        }
      }),
    [increment],
  );

  const addLike = () =>
    startTransition(async () => {
      increment(1);
      toast("♥ Thanks for the love!", { id: "like" });
      await queueLike();
    });
  return { likes, addLike };
};
