import { z } from "zod";

import { resolveAppTimeZone } from "#lib/shared/time-zone.helper";

const envSchema = z.object({
  NEXT_PUBLIC_APP_TIMEZONE: z.string().optional().transform(resolveAppTimeZone),
});

export const ENV = envSchema.parse({
  NEXT_PUBLIC_APP_TIMEZONE: process.env.NEXT_PUBLIC_APP_TIMEZONE,
});
