import * as z from "zod";

export const SITE = "site";

const text = z.string().max(4000);

const webLink = z
  .url({ protocol: /^https?$/ })
  .max(2048)
  .nullable()
  .default(null);
export const siteSchema = z.strictObject({
  title: text.trim().min(1).default("The Little Nest"),
  description: text.default("A place where technology and life intersect."),
  publicDescription: text.default(
    "A personal site with essays and short notes on technology and everyday life.",
  ),
  name: text.default("miku00ee00"),
  greeting: text.default("Hi there"),
  role: text.default("A little about life, as it happens."),
  introduction: text.default(
    "There’s no particular theme here. Just a few stories, passing thoughts, and things I don’t want to forget. Stay for a while, or drop by another day.",
  ),
  links: z
    .strictObject({
      github: webLink,
      email: z
        .url({ protocol: /^mailto$/ })
        .max(2048)
        .nullable()
        .default(null),
      x: webLink,
      bilibili: webLink,
    })
    .prefault({}),
});
export type SiteConfig = z.infer<typeof siteSchema>;
