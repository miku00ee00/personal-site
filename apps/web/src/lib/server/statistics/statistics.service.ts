import "server-only";
import { sql } from "drizzle-orm";

import { db } from "../db/db.instance";
import { configs } from "../db/db.table";

export const increment = async (
  key: "desk.likes" | "desk.visits",
  amount = 1,
) => {
  const [row] = await db
    .insert(configs)
    .values({ key, value: amount })
    .onConflictDoUpdate({
      target: configs.key,
      set: {
        value: sql`to_jsonb(${configs.value}::bigint + ${amount}::bigint)`,
      },
    })
    .returning({ value: sql`${configs.value}::bigint`.mapWith(Number) });
  return row.value;
};
