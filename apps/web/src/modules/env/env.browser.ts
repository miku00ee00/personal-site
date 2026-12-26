import { browserEnvSchema } from "./env.schema";

export const ENV = browserEnvSchema.parse({
  // oxlint-disable-next-line no-restricted-globals
  NEXT_PUBLIC_APP_TIMEZONE: process.env.NEXT_PUBLIC_APP_TIMEZONE,
});
