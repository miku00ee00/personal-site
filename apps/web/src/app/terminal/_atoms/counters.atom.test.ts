import { createStore } from "jotai/vanilla";
import { expect, test, vi } from "vitest";

const syncCounters = vi.fn(async () => ({ likes: 5, visits: 12 }));
vi.doMock("#terminal/actions/counters.actions", () => ({
  syncCounters,
}));
const { countersAtom, counterStateAtom } = await import("./counters.atom");

const advanceTime = (ms: number) => {
  vi.advanceTimersByTime(ms);
  // Let the mocked counter read update the store before assertions.
  return new Promise<void>(queueMicrotask);
};

test("Tree and Bash share the refresh deadline across reader visits", async () => {
  vi.useFakeTimers();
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
    vi.useRealTimers();
  }
});
