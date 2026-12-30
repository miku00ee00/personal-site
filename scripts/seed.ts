import { argv, env } from "node:process";

import { z } from "zod";

import { createDb } from "#db/db.factory";
import { configs, posts, thoughts } from "#db/db.table";
import { ENV } from "#env/env.node";
import { getPublicUrl } from "#s3/s3.service";

import { dataset } from "./seed/content";
import { syncSamples } from "./seed/media";
import { seedTarget } from "./seed/target";
import { syncAudio } from "./sync-audio";

const [mode] = z.tuple([z.enum(["init", "dev"])]).parse(argv.slice(2));
const target = seedTarget(mode, env.SITE_WORKTREE, ENV);
const data = dataset(mode, getPublicUrl);
const db = createDb(ENV.DATABASE_URL, { max: 1 });
try {
  if (
    target === "empty" &&
    ((await db.$count(configs)) ||
      (await db.$count(posts)) ||
      (await db.$count(thoughts)))
  ) {
    console.log(
      "Skipping initialization because the database already contains site data.",
    );
  } else {
    // Publish media before any document can reference it. Missing objects can be retried.
    await syncAudio();
    if (mode === "dev") await syncSamples();
    await db.transaction(async (tx) => {
      await tx.insert(configs).values(data.configs).onConflictDoNothing();
      await tx.insert(posts).values(data.posts).onConflictDoNothing();
      await tx.insert(thoughts).values(data.thoughts).onConflictDoNothing();
    });
    console.log(`Applied ${mode} data. Existing entries were preserved.`);
  }
} finally {
  await db.$client.end();
}
