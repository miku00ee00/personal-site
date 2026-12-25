import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";

import { navigation } from "../layout/navigation.const";

const pageLabel = (pathname: string) => {
  if (pathname.startsWith(`${ROUTES.POSTS}/`)) return "Post";
  return (
    navigation.find(({ href }) => href === pathname)?.label ??
    defaultDictionary.meta.siteTitle
  );
};

export type Transition = Readonly<
  {
    href: string;
    label: string;
    presentation: "greeting" | "title" | "curtain";
  } & (
    | { phase: "intro" | "covering" | "waiting" }
    | { phase: "revealing"; duration: number; animateContent: boolean }
  )
>;

export const createTransition = (
  href: string,
  source: "initial" | "link",
): Transition => ({
  phase: source === "initial" ? "intro" : "covering",
  href,
  label: pageLabel(href),
  presentation:
    source === "link" ? "curtain" : href === ROUTES.HOME ? "greeting" : "title",
});

export const revealPage = (transition: Transition, scrollY: number) => ({
  ...transition,
  phase: "revealing" as const,
  duration: transition.presentation === "greeting" ? 0.65 : 0.55,
  // Keep restored reading positions still while the curtain lifts.
  animateContent: scrollY === 0,
});
