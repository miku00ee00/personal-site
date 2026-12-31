import { argv, env } from "node:process";

import * as Effect from "effect/Effect";
import { z } from "zod";

import { configs, posts, thoughts } from "#db/db.table";
import { Database, Env, S3 } from "#modules/app.layer";

import { dataset } from "./seed/content";
import { syncSamples } from "./seed/media";
import { seedTarget } from "./seed/target";
import { syncAudio } from "./sync-audio";

const [mode] = z.tuple([z.enum(["init", "dev"])]).parse(argv.slice(2));

const settings = Env.pipe(Effect.provide(Env.layer(env)), Effect.runSync);
const target = seedTarget(mode, env.SITE_WORKTREE, settings);

const seed = Effect.gen(function* () {
  const db = yield* Database;
  if (
    target === "empty" &&
    ((yield* db.$count(configs)) ||
      (yield* db.$count(posts)) ||
      (yield* db.$count(thoughts)))
  ) {
    console.log(
      "Skipping initialization because the database already contains site data.",
    );
  } else {
    const s3 = yield* S3;
    const data = dataset(mode, s3.getPublicUrl);
    // Publish media before any document can reference it. Missing objects can be retried.
    yield* syncAudio;
    if (mode === "dev") yield* syncSamples;
    yield* db.batch([
      db.insert(configs).values(data.configs).onConflictDoNothing(),
      db.insert(posts).values(data.posts).onConflictDoNothing(),
      db.insert(thoughts).values(data.thoughts).onConflictDoNothing(),
    ]);
    console.log(`Applied ${mode} data. Existing entries were preserved.`);
  }
});

await seed.pipe(
  Effect.provide([Database.layer({ max: 1, delayMs: 0 }), S3.layer]),
  Effect.provideService(Env, settings),
  Effect.runPromise,
);
