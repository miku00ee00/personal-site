import { setTimeout as delay } from "node:timers/promises";

import { drizzle } from "drizzle-orm/postgres";
import { Pool } from "drizzle-orm/postgres/client";

export const createDb = (url: string, { max = 3, delayMs = 0 } = {}) => {
  const connection = {
    url,
    max,
    prepare: false,
    idleTimeoutMillis: 20_000,
    connectTimeout: 10_000,
  };
  if (!delayMs) return drizzle({ connection });

  // Without automatic pipelining, each query or explicit batch acquires once.
  class DelayedPool extends Pool {
    override async acquire() {
      console.info(`[db] Simulating ${delayMs}ms latency`);
      await delay(delayMs);
      return super.acquire();
    }
  }

  return drizzle({
    client: new DelayedPool({ ...connection, pipeline: false }),
  });
};
