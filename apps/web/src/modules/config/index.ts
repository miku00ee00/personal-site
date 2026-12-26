export {
  CONFIG_KEYS,
  type ConfigKey,
  configKeys,
  type Configs,
  configsSchema,
} from "./config.schema";
export {
  githubUsernameSchema,
  GUESTBOOK,
  type GuestbookEntry,
  guestbookSchema,
  guestbookSubmissionSchema,
} from "./schemas/guestbook.schema";
export { LIKES } from "./schemas/likes.schema";
export { PASSKEY, passkeySchema } from "./schemas/passkey.schema";
export { SITE, type SiteConfig, siteSchema } from "./schemas/site.schema";
export { VISITS } from "./schemas/visits.schema";
