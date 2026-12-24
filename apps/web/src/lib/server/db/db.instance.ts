import "server-only";
import { ENV } from "../env.schema";
import { createDb } from "./db.factory";

export const db = createDb(ENV.DATABASE_URL);
