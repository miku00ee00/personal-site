import { z } from "zod";

const required = z.string().min(1);
const delayMs = z.coerce.number().int().min(0).max(60_000).default(0);

const httpUrl = z
  .url({ protocol: /^https?$/ })
  .transform((value) => value.replace(/\/+$/, ""));

export const envSchema = z.object({
  VERCEL: z.stringbool().default(false),
  NEXT_DELAY_MS: delayMs,
  DB_MAX_CONNECTIONS: z.coerce.number().int().positive().default(3),
  DB_DELAY_MS: delayMs,
  DATABASE_URL: z.url(),
  S3_ENDPOINT: httpUrl,
  S3_PRESIGN_ENDPOINT: httpUrl.optional(),
  S3_REGION: required,
  S3_ACCESS_KEY_ID: required,
  S3_SECRET_ACCESS_KEY: required,
  S3_FORCE_PATH_STYLE: z.stringbool(),
  S3_BUCKET: required,
  S3_PUBLIC_URL: httpUrl,
  AUTH_TOKEN: required,
  NODE_ENV: z.enum(["development", "production", "test"]).optional(),
  NEXT_PUBLIC_APP_TIMEZONE: required,
});

export const browserEnvSchema = envSchema.pick({
  NODE_ENV: true,
  NEXT_PUBLIC_APP_TIMEZONE: true,
});
