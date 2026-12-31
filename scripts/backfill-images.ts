import process from "node:process";

import { and, eq } from "drizzle-orm";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import sharp from "sharp";
import { z } from "zod";

import { downloadBytes } from "#/services/download.service";
import { posts, thoughts } from "#db/db.table";
import { app, Database, runApp } from "#modules/app.layer";
import { documentImages } from "#modules/content/image.helper";

const flags = z
  .array(z.enum(["--apply", "--refresh"]))
  .parse(process.argv.slice(2));
const apply = flags.includes("--apply");
const refresh = flags.includes("--refresh");

const measure = Effect.fn(function* (url: string) {
  const bytes = yield* downloadBytes(url);
  const { autoOrient, pageHeight } = yield* Effect.tryPromise(() =>
    sharp(bytes).metadata(),
  );
  return {
    intrinsicWidth: autoOrient.width,
    intrinsicHeight: pageHeight ?? autoOrient.height,
  };
});

const backfill = Effect.gen(function* () {
  const db = yield* Database;
  const sizes = new Map<string, Effect.Success<ReturnType<typeof measure>>>();
  let count = 0;
  for (const [name, table] of [
    ["post", posts],
    ["thought", thoughts],
  ] as const) {
    const rows = yield* db
      .select({ id: table.id, content: table.content })
      .from(table);
    for (const { id, content } of rows) {
      const updated = structuredClone(content);
      let changed = 0;
      for (const { url, props } of documentImages(updated)) {
        if (!refresh && props.intrinsicWidth && props.intrinsicHeight) continue;
        let size = sizes.get(url);
        if (!size) {
          const result = yield* Effect.result(measure(url));
          if (Result.isFailure(result)) {
            console.warn(`Could not measure an image in ${name} ${id}.`);
            process.exitCode = 1;
            continue;
          }
          size = result.success;
          sizes.set(url, size);
        }
        if (
          props.intrinsicWidth === size.intrinsicWidth &&
          props.intrinsicHeight === size.intrinsicHeight
        )
          continue;
        Object.assign(props, size);
        changed++;
      }
      if (!apply) {
        count += changed;
        continue;
      }
      if (!changed) continue;
      // A concurrent edit must win over this snapshot.
      const saved = yield* db
        .update(table)
        .set({ content: updated })
        .where(and(eq(table.id, id), eq(table.content, content)))
        .returning({ id: table.id });
      if (saved.length) count += changed;
      else {
        console.warn(
          `Skipped concurrent edit to ${name} ${id}. Rerun to retry.`,
        );
        process.exitCode = 1;
      }
    }
  }
  console.log(
    apply
      ? `Updated ${count} image blocks.`
      : `Dry run: ${count} image blocks need new dimensions.`,
  );
});

try {
  await backfill.pipe(runApp);
} finally {
  await app.dispose();
}
