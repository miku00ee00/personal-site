// Centralized management of all route paths
export const ROUTES = {
  // Public routes
  HOME: "/",
  TERMINAL: "/terminal",
  POSTS: "/posts",
  POST: (id: string) => `/posts/${id}`,
  THOUGHTS: "/thoughts",
  FILES: [
    "/rss.xml",
    "/sitemap.xml",
    "/llms.txt",
    "/robots.txt",
    "/favicon.svg",
  ],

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
