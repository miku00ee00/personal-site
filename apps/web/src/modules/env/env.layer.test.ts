import * as Effect from "effect/Effect";
import { expect, test, vi } from "vitest";

import { Env, EnvError } from "./env.layer";
import { envSchema } from "./env.schema";

vi.mock("server-only", () => ({}));

const settings = {
  DATABASE_URL: "postgresql://localhost/test",
  S3_ENDPOINT: "http://storage:8333/",
  S3_REGION: "us-east-1",
  S3_ACCESS_KEY_ID: "test",
  S3_SECRET_ACCESS_KEY: "test",
  S3_FORCE_PATH_STYLE: "true",
  S3_BUCKET: "bucket",
  S3_PUBLIC_URL: "https://example.org/bucket/",
  AUTH_TOKEN: "test",
  NEXT_PUBLIC_APP_TIMEZONE: "UTC",
};

test("the layer validates, normalizes and freezes settings", () => {
  const env = Env.pipe(
    Effect.provide(Env.layer({ ...settings, DB_DELAY_MS: "123" })),
    Effect.runSync,
  );
  expect(env).toMatchObject({
    DB_DELAY_MS: 123,
    DB_MAX_CONNECTIONS: 3,
    NEXT_DELAY_MS: 0,
    S3_FORCE_PATH_STYLE: true,
    S3_PUBLIC_URL: "https://example.org/bucket",
  });
  expect(Object.isFrozen(env)).toBe(true);
});

test("keeps an explicit signing endpoint even when it matches the S3 endpoint", () => {
  const parse = (endpoint?: string) =>
    envSchema.parse({ ...settings, S3_PRESIGN_ENDPOINT: endpoint })
      .S3_PRESIGN_ENDPOINT;
  expect(parse()).toBeUndefined();
  expect(parse("http://storage:8333")).toBe("http://storage:8333");
  expect(parse("https://objects.example.org/")).toBe(
    "https://objects.example.org",
  );
});

test("connection limits must be positive integers", () => {
  expect(
    envSchema.parse({ ...settings, DB_MAX_CONNECTIONS: "5" })
      .DB_MAX_CONNECTIONS,
  ).toBe(5);
  for (const value of ["0", "-1", "1.5", "invalid"]) {
    expect(
      envSchema.safeParse({ ...settings, DB_MAX_CONNECTIONS: value }).success,
    ).toBe(false);
  }
});

test("invalid settings report keys without leaking their values", () => {
  const layer = Env.layer({
    ...settings,
    DATABASE_URL: "private-invalid-url",
    AUTH_TOKEN: undefined,
    DB_DELAY_MS: "60001",
  });
  const error = Env.pipe(Effect.provide(layer), Effect.flip, Effect.runSync);
  expect(error).toBeInstanceOf(EnvError);
  expect(error.keys).toEqual(
    expect.arrayContaining(["DATABASE_URL", "AUTH_TOKEN", "DB_DELAY_MS"]),
  );
  expect(error.message).not.toContain("private-invalid-url");
  expect(JSON.stringify(error)).not.toContain("private-invalid-url");
  expect(() => Env.pipe(Effect.provide(layer), Effect.runSync)).toThrow(
    EnvError,
  );
});

test("explicit settings are validated and cached separately for each layer", () => {
  const first = Env.layer({ ...settings, DB_MAX_CONNECTIONS: "1" });
  const second = Env.layer({ ...settings, DB_MAX_CONNECTIONS: "5" });
  const read = (layer: ReturnType<typeof Env.layer>) =>
    Env.pipe(Effect.provide(layer), Effect.runSync);
  const snapshot = read(first);
  expect(snapshot.DB_MAX_CONNECTIONS).toBe(1);
  expect(read(second).DB_MAX_CONNECTIONS).toBe(5);
  expect(read(first)).toBe(snapshot);
});
