export const siteOrigin = "https://blog.muyu258.me";

export const feedAlternates = { types: { "application/rss+xml": "/rss.xml" } };

export function pageAlternates(canonical: string) {
  return { ...feedAlternates, canonical };
}

export function siteUrl(path: string): string {
  return new URL(path, siteOrigin).href;
}
