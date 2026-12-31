import * as z from "zod";

import { PASSKEY, passkeySchema } from "./schemas/passkey.schema";
import { SITE, siteSchema } from "./schemas/site.schema";

export const LIKES = "desk.likes";
export const VISITS = "desk.visits";
const counter = z.int().nonnegative().default(0);

export const configsSchema = z.strictObject({
  [PASSKEY]: passkeySchema.optional(),
  [SITE]: siteSchema.prefault({}),
  [LIKES]: counter,
  [VISITS]: counter,
});
export type Configs = z.infer<typeof configsSchema>;
export type ConfigKey = keyof Configs;
export const configKeys = configsSchema.keyof().options;
