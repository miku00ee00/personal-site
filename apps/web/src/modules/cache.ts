import type { ConfigKey } from "#modules/config";

export const CACHE_TAGS = {
  posts: "content:posts",
  post: (id: string) => `content:post:${id.toLowerCase()}`,
  thoughts: "content:thoughts",
  config: (key: ConfigKey) => `config:${key}`,
  audio: "audio:library",
} as const;
