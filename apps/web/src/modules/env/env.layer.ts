import "server-only";
import * as Context from "effect/Context";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type { z } from "zod";

import { envSchema } from "./env.schema";

export type ServerEnv = Readonly<z.infer<typeof envSchema>>;

export class EnvError extends Data.TaggedError("EnvError")<{
  readonly keys: readonly string[];
}> {
  override get message() {
    return `Invalid server settings: ${this.keys.join(", ")}`;
  }
}

export class Env extends Context.Service<Env, ServerEnv>()("Env") {
  static readonly layer = (source: unknown) =>
    Layer.effect(
      this,
      Effect.gen(function* () {
        const result = envSchema.safeParse(source);
        if (!result.success) {
          const keys = result.error.issues.map((issue) => issue.path.join("."));
          return yield* new EnvError({ keys: [...new Set(keys)] });
        }
        return Object.freeze(result.data);
      }).pipe(Effect.cached, Effect.runSync),
    );
}
