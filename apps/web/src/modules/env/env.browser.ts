import { browserEnvSchema } from "./env.schema";

// Next.js inlines static references in the browser bundle.
export const ENV = browserEnvSchema.parse({
  // oxlint-disable-next-line no-restricted-globals
  NODE_ENV: process.env.NODE_ENV,
  // oxlint-disable-next-line no-restricted-globals
  NEXT_PUBLIC_APP_TIMEZONE: process.env.NEXT_PUBLIC_APP_TIMEZONE,
});
