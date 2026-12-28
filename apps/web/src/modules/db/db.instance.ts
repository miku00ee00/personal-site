import "server-only";
import { ENV } from "#env/env.node";

import { createDb } from "./db.factory";

export const db = createDb(ENV.DATABASE_URL, { delayMs: ENV.DB_DELAY_MS });
