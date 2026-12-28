import process from "node:process";

import { and, eq } from "drizzle-orm";
import sharp from "sharp";
import { z } from "zod";

import { downloadBytes } from "#/services/download.service";
import { db } from "#db/db.instance";
import { posts, thoughts } from "#db/db.table";
import { documentImages } from "#modules/content/image.helper";

const flags = z
  .array(z.enum(["--apply", "--refresh"]))
  .parse(process.argv.slice(2));
const apply = flags.includes("--apply");
const refresh = flags.includes("--refresh");

const measure = async (url: string) => {
  const bytes = await downloadBytes(url);
  const { autoOrient, pageHeight } = await sharp(bytes).metadata();
  return {
    intrinsicWidth: autoOrient.width,
    intrinsicHeight: pageHeight ?? autoOrient.height,
  };
};

const sizes = new Map<string, Awaited<ReturnType<typeof measure>>>();
let count = 0;
try {
  for (const [name, table] of [
    ["post", posts],
    ["thought", thoughts],
  ] as const) {
    const rows = await db
      .select({ id: table.id, content: table.content })
      .from(table);
    for (const { id, content } of rows) {
      const updated = structuredClone(content);
      let changed = 0;
      for (const { url, props } of documentImages(updated)) {
        if (!refresh && props.intrinsicWidth && props.intrinsicHeight) continue;
        try {
          const size = sizes.get(url) ?? (await measure(url));
          sizes.set(url, size);
          if (
            props.intrinsicWidth === size.intrinsicWidth &&
            props.intrinsicHeight === size.intrinsicHeight
          )
            continue;
          Object.assign(props, size);
          changed++;
        } catch {
          console.warn(`Could not measure an image in ${name} ${id}.`);
          process.exitCode = 1;
        }
      }
      if (!apply) {
        count += changed;
        continue;
      }
      if (!changed) continue;
      // A concurrent edit must win over this snapshot.
      const saved = await db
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
} finally {
  await db.$client.end();
}
