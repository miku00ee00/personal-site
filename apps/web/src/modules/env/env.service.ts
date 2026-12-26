import "server-only";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

import { envSchema } from "./env.schema";

// oxlint-disable-next-line no-restricted-globals
const env = process.env;

export const ENV = envSchema.parse(
  env.VERCEL === "1" || env.NEXT_PHASE === PHASE_PRODUCTION_BUILD
    ? { ...env, NEXT_DELAY_MS: 0, DB_DELAY_MS: 0 }
    : env,
);
