"use client";

import {
  createContext,
  use,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";

import { lockScrolling } from "#site/browser/scroll-lock.browser";

import { useSite } from "../site-provider.component";
import { Curtain } from "./curtain.component";
import { usePageTransition } from "./page-transition.hook";

type Navigation = ReturnType<typeof usePageTransition>["navigation"];
const NavigationContext = createContext<Navigation | null>(null);

export const usePublicNavigation = () => {
  const navigation = use(NavigationContext);
  if (!navigation) throw new Error("Public navigation requires PageTransition");
  return navigation;
};

export const PageTransition = ({
  children,
}: Readonly<{ children: ReactNode }>) => {
  const { title } = useSite();
  const content = useRef<HTMLDivElement>(null);
  const curtain = useRef<HTMLDialogElement>(null);
  const { navigation, transition, complete } = usePageTransition(
    content,
    title,
  );
  const { active } = navigation;

  useLayoutEffect(() => {
    const node = content.current;
    if (!node) return;
    if (!active) {
      const main = node.querySelector("main");
      const heading = [...node.querySelectorAll<HTMLElement>("main h1")].find(
        (element) => element.getClientRects().length > 0,
      );
      (heading ?? main)?.focus({ preventScroll: true });
      return;
    }
    node.inert = true;
    // Lock the viewport so the sticky header keeps its scroll container when Lenis stops.
    const unlock = lockScrolling(node.ownerDocument.documentElement);
    curtain.current?.focus({ preventScroll: true });
    return () => {
      unlock();
      node.inert = false;
    };
  }, [active]);

  return (
    <NavigationContext value={navigation}>
      {children}
      {transition && (
        <Curtain
          transition={transition}
          curtain={curtain}
          onComplete={complete}
        />
      )}
    </NavigationContext>
  );
};
