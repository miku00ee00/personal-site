import { expect, jest, mock, test } from "bun:test";

import { createStore } from "jotai/vanilla";

const syncCounters = mock(async () => ({ likes: 5, visits: 12 }));
await mock.module("#terminal/actions/counters.actions", () => ({
  syncCounters,
}));
const { countersAtom, counterStateAtom } = await import("./counters.atom");

const advanceTime = (ms: number) => {
  jest.advanceTimersByTime(ms);
  // Let the mocked counter read update the store before assertions.
  return new Promise<void>(queueMicrotask);
};

test("Tree and Bash share the refresh deadline across reader visits", async () => {
  jest.useFakeTimers();
  try {
    const store = createStore();
    const subscribe = () => store.sub(countersAtom, () => {});
    const likes = subscribe();
    const visits = subscribe();
    expect(syncCounters).toHaveBeenCalledTimes(1);
    likes();
    visits();

    await advanceTime(20_000);
    const bash = subscribe();
    expect(store.get(countersAtom)).toMatchObject({
      visits: 12,
      loading: false,
    });
    await advanceTime(39_999);
    expect(syncCounters).toHaveBeenCalledTimes(1);

    store.set(counterStateAtom, (state) => ({
      ...state,
      likes: 8,
      pending: 1,
    }));
    await advanceTime(1);
    expect(syncCounters).toHaveBeenCalledTimes(2);
    expect(store.get(countersAtom)).toMatchObject({ likes: 8, pending: 1 });
    bash();

    await advanceTime(120_000);
    expect(syncCounters).toHaveBeenCalledTimes(2);
    const tree = subscribe();
    expect(syncCounters).toHaveBeenCalledTimes(3);
    tree();
  } finally {
    jest.useRealTimers();
  }
});
