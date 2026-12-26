import { drizzle } from "drizzle-orm/postgres";

export const createDb = (url: string, max = 3) =>
  drizzle({
    connection: {
      url,
      max,
      prepare: false,
      idleTimeoutMillis: 20_000,
      connectTimeout: 10_000,
    },
  });
