export const CACHE_TAGS = {
  posts: "content:posts",
  post: (id: string) => `content:post:${id.toLowerCase()}`,
  thoughts: "content:thoughts",
  desk: "desk:configuration",
} as const;
