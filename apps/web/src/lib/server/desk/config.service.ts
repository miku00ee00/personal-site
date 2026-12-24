import "server-only";
import { eq } from "drizzle-orm";

import { db } from "../db/db.instance";
import { configs } from "../db/db.table";

export const readConfig = async (key: string) => {
  const rows = await db
    .select({ value: configs.value })
    .from(configs)
    .where(eq(configs.key, key));
  return rows.at(0)?.value;
};
