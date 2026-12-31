import { S3Client } from "@aws-sdk/client-s3";
import { EffectDrizzleQueryError } from "drizzle-orm/effect-core";
import { Connection, Pool } from "drizzle-orm/postgres/client";
import * as Effect from "effect/Effect";
import { HttpClient } from "effect/http/HttpClient";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Env } from "#env/env.layer";
import { envSchema } from "#env/env.schema";

import { Database } from "./db.layer";
import { posts, thoughts } from "./db.table";

vi.mock("server-only", () => ({}));

const env = envSchema.parse({
  DATABASE_URL: "postgresql://localhost/test",
  S3_ENDPOINT: "http://storage:8333",
  S3_REGION: "us-east-1",
  S3_ACCESS_KEY_ID: "test",
  S3_SECRET_ACCESS_KEY: "test",
  S3_FORCE_PATH_STYLE: "true",
  S3_BUCKET: "bucket",
  S3_PUBLIC_URL: "https://example.org/bucket",
  AUTH_TOKEN: "test",
  NEXT_PUBLIC_APP_TIMEZONE: "UTC",
});

beforeEach(() => {
  // The driver checks the connection metadata on first use.
  vi.spyOn(Pool.prototype, "acquire").mockResolvedValue(
    new Connection<{ pooled: true }>({ url: env.DATABASE_URL }),
  );
  vi.spyOn(Pool.prototype, "release").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

test("the layer shares a pool until its scope closes, even on failure", async () => {
  const end = vi.spyOn(Pool.prototype, "end");
  const program = Effect.gen(function* () {
    const db = yield* Database;
    expect(yield* Database).toBe(db);
    expect(end).not.toHaveBeenCalled();
    return yield* Effect.fail("stop");
  });
  const failure = await program.pipe(
    Effect.provide(Database.layer()),
    Effect.provideService(Env, env),
    Effect.flip,
    Effect.runPromise,
  );
  expect(failure).toBe("stop");
  expect(end).toHaveBeenCalledTimes(1);
});

test("layer options follow the same limits as server settings", () => {
  expect(() => Database.layer({ max: 0 })).toThrow();
  expect(() => Database.layer({ delayMs: 60_001 })).toThrow();
});

test("the same layer shares its database and a custom layer has its own", async () => {
  const layer = Database.layer();
  const temporary = { ...env, DB_MAX_CONNECTIONS: 1 };
  const program = Effect.gen(function* () {
    const shared = yield* Database;
    const read = Effect.gen(function* () {
      expect((yield* Env).DB_MAX_CONNECTIONS).toBe(1);
      return yield* Database;
    });
    expect(yield* read.pipe(Effect.provideService(Env, temporary))).toBe(
      shared,
    );

    const reused = yield* read.pipe(
      Effect.provide(layer),
      Effect.provideService(Env, temporary),
    );
    expect(reused).toBe(shared);
    yield* Effect.gen(function* () {
      const isolated = yield* Database;
      expect(isolated).not.toBe(shared);
      expect(yield* Database).toBe(isolated);
      expect((yield* Env).DB_MAX_CONNECTIONS).toBe(3);
    }).pipe(Effect.provide(Database.layer({ max: 1, delayMs: 0 })));
    expect(yield* Database).toBe(shared);
  });
  await program.pipe(
    Effect.provide(layer),
    Effect.provideService(Env, env),
    Effect.runPromise,
  );
});

test("a directory batch uses one pool call with a read-only snapshot", async () => {
  const empty = { rows: [], columns: [], rowCount: 0, command: "SELECT" };
  const batch = vi
    .spyOn(Pool.prototype, "batch")
    .mockResolvedValue([empty, empty]);
  const options = { readOnly: true, isolation: "repeatable read" } as const;
  const program = Effect.gen(function* () {
    const db = yield* Database;
    return yield* db.batch(
      [db.select().from(posts), db.select().from(thoughts)],
      options,
    );
  });
  expect(batch).not.toHaveBeenCalled();
  const rows = await program.pipe(
    Effect.provide(Database.layer()),
    Effect.provideService(Env, env),
    Effect.runPromise,
  );
  expect(rows).toEqual([[], []]);
  expect(batch).toHaveBeenCalledExactlyOnceWith(expect.any(Array), options);
});

test("native queries preserve failures without retrying", async () => {
  const cause = new Error("Connection lost");
  const query = vi.spyOn(Pool.prototype, "query").mockImplementation(() => {
    throw cause;
  });
  const error = await Effect.gen(function* () {
    const db = yield* Database;
    return yield* db.select().from(posts);
  }).pipe(
    Effect.provide(Database.layer()),
    Effect.provideService(Env, env),
    Effect.flip,
    Effect.runPromise,
  );
  expect(error).toBeInstanceOf(EffectDrizzleQueryError);
  expect(query).toHaveBeenCalledTimes(1);
});

test("a failed first connection closes the pool", async () => {
  const acquire = vi.spyOn(Pool.prototype, "acquire");
  acquire.mockRejectedValueOnce(new Error("Offline"));
  const end = vi.spyOn(Pool.prototype, "end");
  await expect(
    Database.pipe(
      Effect.provide(Database.layer()),
      Effect.provideService(Env, env),
      Effect.runPromise,
    ),
  ).rejects.toThrow();
  expect(acquire).toHaveBeenCalledOnce();
  expect(end).toHaveBeenCalledOnce();
});

test("the runtime connects lazily, recovers from failed initialization and shares the pool", async () => {
  for (const [key, value] of Object.entries(env))
    vi.stubEnv(key, String(value));
  vi.stubEnv("S3_PRESIGN_ENDPOINT", env.S3_ENDPOINT);
  const destroy = vi.spyOn(S3Client.prototype, "destroy");
  const acquire = vi.spyOn(Pool.prototype, "acquire");
  const end = vi.spyOn(Pool.prototype, "end");
  const { app, runApp, S3 } = await import("../app.layer");
  try {
    const [snapshot, s3, http] = await Promise.all([
      Env.pipe(runApp),
      S3.pipe(runApp),
      HttpClient.pipe(runApp),
    ]);
    vi.stubEnv("DB_MAX_CONNECTIONS", "7");
    expect(await Env.pipe(runApp)).toBe(snapshot);
    expect(acquire).not.toHaveBeenCalled();
    acquire.mockRejectedValueOnce(new Error("Offline"));
    await expect(Database.pipe(runApp)).rejects.toThrow();
    expect(end).toHaveBeenCalledOnce();
    expect(await Env.pipe(runApp)).toBe(snapshot);
    expect(await S3.pipe(runApp)).toBe(s3);
    expect(acquire).toHaveBeenCalledOnce();
    const program = Effect.gen(function* () {
      return {
        db: yield* Database,
        s3: yield* S3,
        http: yield* HttpClient,
        env: yield* Env,
      };
    });
    const [first, second] = await Promise.all([
      program.pipe(runApp),
      program.pipe(runApp),
    ]);
    expect(first.env).toBe(snapshot);
    expect(first.db).toBe(second.db);
    expect(first.s3).toBe(s3);
    expect(first.s3).toBe(second.s3);
    expect(first.http).toBe(http);
    expect(first.http).toBe(second.http);
    expect(await Database.pipe(runApp)).toBe(first.db);
    expect(acquire).toHaveBeenCalledTimes(2);
    expect(destroy).not.toHaveBeenCalled();
  } finally {
    await app.dispose();
  }
  expect(destroy).toHaveBeenCalledTimes(2);
  expect(end).toHaveBeenCalledTimes(2);
});
