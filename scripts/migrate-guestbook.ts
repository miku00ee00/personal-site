import { eq, sql } from "drizzle-orm";
import { getViewConfig } from "drizzle-orm/pg-core";
import * as z from "zod";

import { db } from "#lib/server/db/db.instance";
import { configs } from "#lib/server/db/db.table";
import { statistics } from "#lib/server/db/db.view";
import { GUESTBOOK, guestbookSchema } from "#lib/shared/config";

const legacy = z.object({
  entries: z.array(
    guestbookSchema.extend({ status: z.enum(["show", "hide"]).optional() }),
  ),
});

try {
  const [apply] = z
    .tuple([z.literal("--apply").optional()])
    .parse(process.argv.slice(2));
  await db.transaction(async (tx) => {
    if (apply)
      await tx.execute(
        sql`lock table site.configs in share row exclusive mode`,
      );
    const rows = await tx
      .select()
      .from(configs)
      .where(eq(configs.key, GUESTBOOK));
    const row = rows.at(0);
    if (row && !Array.isArray(row.value)) {
      const { entries } = legacy.parse(row.value);
      const notes = entries.flatMap(({ status, ...note }) =>
        status === "hide" ? [] : [note],
      );
      console.log(
        "Public notes",
        notes.length,
        "Archived only",
        entries.length - notes.length,
      );
      if (apply) {
        await tx
          .update(configs)
          .set({ key: `${GUESTBOOK}.legacy` })
          .where(eq(configs.key, GUESTBOOK));
        await tx.insert(configs).values({ key: GUESTBOOK, value: notes });
      }
    } else {
      console.log(
        "Public notes",
        z.array(guestbookSchema).parse(row?.value ?? []).length,
      );
    }
    if (apply) {
      const { query } = getViewConfig(statistics);
      await tx.execute(
        sql`create or replace view site.statistics as ${query}`.inlineParams(),
      );
    }
  });
} finally {
  await db.$client.end();
}
