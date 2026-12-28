import { env } from "node:process";

import { defineConfig } from "drizzle-kit";
import { z } from "zod";

export default defineConfig({
  dialect: "postgresql",
  schema: ["./src/modules/db/db.table.ts", "./src/modules/db/db.view.ts"],
  schemaFilter: ["site"],
  dbCredentials: { url: z.url().parse(env.DATABASE_MIGRATION_URL) },
});
