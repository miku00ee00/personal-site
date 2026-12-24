export const siteOrigin = "https://blog.muyu258.me";

export const feedAlternates = { types: { "application/rss+xml": "/rss.xml" } };

export const pageAlternates = (canonical: string) => ({
  ...feedAlternates,
  canonical,
});

export const siteUrl = (path: string): string => new URL(path, siteOrigin).href;
