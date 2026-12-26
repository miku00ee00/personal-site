import { ROUTES } from "#modules/routes/routes.const";

export const navigation = [
  { href: ROUTES.HOME, label: "Home" },
  { href: ROUTES.POSTS, label: "Posts" },
  { href: ROUTES.THOUGHTS, label: "Thoughts" },
  { href: ROUTES.TERMINAL, label: "Terminal" },
] as const;
