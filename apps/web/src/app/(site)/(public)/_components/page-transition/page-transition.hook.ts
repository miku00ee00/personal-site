import {
  usePathname,
  useRouter,
  useSelectedLayoutSegment,
} from "next/navigation";
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

import { ROUTES } from "#modules/routes/routes.const";

import { greetingDuration } from "./greeting.component";
import { waitForPage } from "./page-loading.browser";
import {
  createTransition,
  revealPage,
  type Transition,
} from "./page-transition.helper";

const titleHoldMs = 280;
const animationTimeoutMs = 1500;

export const usePageTransition = (
  content: RefObject<HTMLDivElement | null>,
  title: string,
) => {
  const router = useRouter();
  const url = usePathname();
  // Prerendered home HTML can use /index. The matched segment stays stable.
  const pathname = useSelectedLayoutSegment() === null ? ROUTES.HOME : url;
  const previousPath = useRef(pathname);
  const pending = useRef<Transition | null>(null);
  const [transition, setTransition] = useState<Transition | null>(() =>
    createTransition(pathname, "initial", title),
  );

  const prefetch = (href: string) => router.prefetch(href, { kind: "full" });

  const navigate = (href: string) => {
    if (transition || pathname === href) return;
    prefetch(href);
    setTransition(createTransition(href, "link", title));
  };

  const complete = useCallback(() => {
    // Ignore late callbacks after cancellation or a timeout.
    if (!transition || pending.current !== transition) return;
    pending.current = null;
    if (transition.phase === "revealing") {
      setTransition(null);
      return;
    }
    setTransition({ ...transition, phase: "waiting" });
    if (transition.phase === "covering") router.push(transition.href);
  }, [router, transition]);

  useLayoutEffect(() => {
    const cancel = () => setTransition(null);
    const root = document.documentElement;
    if (root.hasAttribute("data-history-restore")) {
      root.removeAttribute("data-history-restore");
      cancel();
    }
    window.addEventListener("popstate", cancel);
    return () => window.removeEventListener("popstate", cancel);
  }, []);

  useLayoutEffect(() => {
    const changed = previousPath.current !== pathname;
    previousPath.current = pathname;
    if (!transition) return;
    const { phase, href, presentation } = transition;
    // Redirects can replace the destination while the curtain is up.
    if (changed && pathname !== href) {
      setTransition(null);
      return;
    }
    if (phase === "waiting") {
      if (pathname !== href || !content.current) return;
      return waitForPage(content.current, () =>
        setTransition(revealPage(transition, window.scrollY)),
      );
    }

    const introMs =
      presentation === "greeting" ? greetingDuration : titleHoldMs;
    pending.current = transition;
    const timer = setTimeout(
      complete,
      phase === "intro" ? introMs : animationTimeoutMs,
    );
    return () => {
      clearTimeout(timer);
      pending.current = null;
    };
  }, [complete, content, pathname, transition]);

  return {
    navigation: {
      pathname,
      prefetch,
      navigate,
      active: transition !== null,
      content,
      entryDuration:
        transition?.phase === "revealing" && transition.animateContent
          ? transition.duration
          : 0,
    },
    transition,
    complete,
  };
};
