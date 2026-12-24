import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

export const createDb = (url: string, max = 3) =>
  drizzle(
    postgres(url, {
      max,
      prepare: false,
      idle_timeout: 20,
      connect_timeout: 10,
    }),
  );
