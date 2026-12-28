import * as z from "zod";

import { LIKES, likesSchema } from "./schemas/likes.schema";
import { PASSKEY, passkeySchema } from "./schemas/passkey.schema";
import { SITE, siteSchema } from "./schemas/site.schema";
import { VISITS, visitsSchema } from "./schemas/visits.schema";

export const CONFIG_KEYS = { SITE, LIKES, VISITS, PASSKEY } as const;

export const configsSchema = z.strictObject({
  [PASSKEY]: passkeySchema.optional(),
  [SITE]: siteSchema.prefault({}),
  [LIKES]: likesSchema,
  [VISITS]: visitsSchema,
});
export type Configs = z.infer<typeof configsSchema>;
export type ConfigKey = keyof Configs;
export const configKeys = configsSchema.keyof().options;
