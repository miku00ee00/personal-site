import { ROUTES } from "./routes.const";

export const siteOrigin = "https://blog.muyu258.me";

export const birdIcons = (
  state?: "reading" | "singing" | "headphones" | "sleeping",
) => ({
  icon: {
    url: state ? `/icons/${state}.svg` : ROUTES.FAVICON,
    type: "image/svg+xml",
    sizes: "any",
  },
  apple: "/apple-touch-icon.png",
});

export const feedAlternates = { types: { "application/rss+xml": ROUTES.RSS } };

export const pageAlternates = (canonical: string) => ({
  ...feedAlternates,
  canonical,
});

export const siteUrl = (path: string): string => new URL(path, siteOrigin).href;

export const robots = {
  rules: {
    userAgent: "*",
    allow: "/",
    disallow: "/dashboard",
  },
  sitemap: siteUrl(ROUTES.SITEMAP),
};
