import "server-only";
import { setTimeout as delay } from "node:timers/promises";

import { Pool, type PoolConfig } from "drizzle-orm/postgres/client";
import {
  DrizzlePostgresClient,
  makeWithDefaults,
} from "drizzle-orm/postgres/effect";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";

import { Env } from "#env/env.layer";
import { envSchema } from "#env/env.schema";

class DelayedPool extends Pool {
  readonly delayMs: number;
  private connecting = true;

  constructor(connection: PoolConfig, delayMs: number) {
    // Without automatic pipelining, each query or explicit batch acquires once.
    super({ ...connection, pipeline: false });
    this.delayMs = delayMs;
  }

  override async acquire() {
    // The Effect driver checks out a connection once during initialization.
    if (this.connecting) {
      this.connecting = false;
      return super.acquire();
    }
    console.info(`[db] Simulating ${this.delayMs}ms latency`);
    await delay(this.delayMs);
    return super.acquire();
  }
}

type Options = { max?: number; delayMs?: number };

const makeDatabase = ({ max, delayMs }: Options) =>
  Effect.gen(function* () {
    const env = yield* Env;
    const scope = yield* Effect.scope;
    const latency = delayMs ?? env.DB_DELAY_MS;
    const connection = {
      url: env.DATABASE_URL,
      max: max ?? env.DB_MAX_CONNECTIONS,
      prepare: false,
      idleTimeoutMillis: 20_000,
      connectTimeout: 10_000,
    };
    const acquire = Effect.acquireRelease(
      Effect.sync(() =>
        latency ? new DelayedPool(connection, latency) : new Pool(connection),
      ),
      (pool) => Effect.promise(() => pool.end()),
    );
    // Share successful initialization for the layer lifetime. Retry only on the next lookup.
    const connect = Effect.gen(function* () {
      const client = DrizzlePostgresClient.fromPool({ acquire });
      const context = yield* Layer.buildWithScope(
        DrizzlePostgresClient.layerFrom(client),
        scope,
      );
      return yield* makeWithDefaults().pipe(Effect.provide(context));
    });
    return yield* Effect.cachedWithTTL(connect, (exit) =>
      Exit.isSuccess(exit) ? Infinity : 0,
    );
  });

class DatabasePool extends Context.Service<
  DatabasePool,
  Effect.Success<ReturnType<typeof makeDatabase>>
>()("DatabasePool") {}

export const Database = Object.assign(Effect.flatten(DatabasePool), {
  layer: (options: Options = {}) => {
    if (options.max !== undefined)
      envSchema.shape.DB_MAX_CONNECTIONS.parse(options.max);
    if (options.delayMs !== undefined)
      envSchema.shape.DB_DELAY_MS.parse(options.delayMs);
    return Layer.effect(DatabasePool, makeDatabase(options));
  },
});
