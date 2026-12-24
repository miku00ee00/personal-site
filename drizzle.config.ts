import { defineConfig } from "drizzle-kit";
import { z } from "zod";

const url = z
  .url()
  .parse(process.env.DATABASE_MIGRATION_URL || process.env.DATABASE_URL);

export default defineConfig({
  dialect: "postgresql",
  schema: ["./src/lib/server/db/db.table.ts", "./src/lib/server/db/db.view.ts"],
  schemaFilter: ["site"],
  dbCredentials: { url },
});
