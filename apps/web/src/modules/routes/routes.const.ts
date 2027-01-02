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
    FILES: "/dashboard/files",
    POSTS: "/dashboard/posts",
    NEW_POST: "/dashboard/posts/new",
    EDIT_POST: (id: string) => `/dashboard/posts/${id}/edit`,
    THOUGHTS: "/dashboard/thoughts",
    NEW_THOUGHT: "/dashboard/thoughts/new",
    EDIT_THOUGHT: (id: string) => `/dashboard/thoughts/${id}/edit`,
  },
} as const;
