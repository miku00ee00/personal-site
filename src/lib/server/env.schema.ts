import "server-only";
import { z } from "zod";

const required = z.string().min(1);

const httpUrl = z
  .url({ protocol: /^https?$/ })
  .transform((value) => value.replace(/\/+$/, ""));

const envSchema = z.object({
  DATABASE_URL: z.url(),
  S3_ENDPOINT: httpUrl,
  S3_REGION: required,
  S3_ACCESS_KEY_ID: required,
  S3_SECRET_ACCESS_KEY: required,
  S3_FORCE_PATH_STYLE: z.stringbool().default(true),
  S3_BUCKET: required,
  S3_PUBLIC_URL: httpUrl,
  ADMIN_TOKEN: required,
  NODE_ENV: z.string().optional(),
});

export const ENV = envSchema.parse(process.env);
