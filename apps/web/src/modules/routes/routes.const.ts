export const REPOSITORY_URL = "https://github.com/miku00ee00/personal-site";

export const ROUTES = {
  // Public routes
  HOME: "/",
  TERMINAL: "/terminal",
  POSTS: "/posts",
  POST: (id: string) => `/posts/${id}`,
  THOUGHTS: "/thoughts",
  RSS: "/rss.xml",
  SITEMAP: "/sitemap.xml",
  LLMS: "/llms.txt",
  ROBOTS: "/robots.txt",
  FAVICON: "/favicon.svg",

  // Auth routes
  AUTH: "/auth",

  // Dashboard routes
  DASHBOARD_ROOT: "/dashboard",
  DASHBOARD: {
    HOME: "/dashboard/home",
    GUESTBOOK: "/dashboard/guestbook",
    FILES: "/dashboard/files",
    POSTS: "/dashboard/posts",
    THOUGHTS: "/dashboard/thoughts",
  },
} as const;
