import { z } from "zod";

import { timeZoneSchema } from "#lib/shared/time-zone.schema";

const envSchema = z.object({
  NEXT_PUBLIC_APP_TIMEZONE: timeZoneSchema,
});

export const ENV = envSchema.parse({
  NEXT_PUBLIC_APP_TIMEZONE: process.env.NEXT_PUBLIC_APP_TIMEZONE,
});
