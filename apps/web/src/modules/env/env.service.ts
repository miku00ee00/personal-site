import "server-only";
import { envSchema } from "./env.schema";

// oxlint-disable-next-line no-restricted-globals
export const ENV = envSchema.parse(process.env);
