export const siteOrigin = "https://blog.muyu258.me";

export const birdIcons = (
  state?: "reading" | "singing" | "headphones" | "sleeping",
) => ({
  icon: {
    url: state ? `/icons/${state}.svg` : "/favicon.svg",
    type: "image/svg+xml",
    sizes: "any",
  },
  apple: "/apple-touch-icon.png",
});

export const feedAlternates = { types: { "application/rss+xml": "/rss.xml" } };

export const pageAlternates = (canonical: string) => ({
  ...feedAlternates,
  canonical,
});

export const siteUrl = (path: string): string => new URL(path, siteOrigin).href;
