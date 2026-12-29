import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

import {
  getDocument,
  getWindow,
  onDocumentEvent,
  onWindowEvent,
} from "#modules/browser";
import type { ArticleHeading } from "#site/helpers/article.helper";

import { tocWideQuery } from "./article-toc.style";

export const useArticleToc = (headings: readonly ArticleHeading[]) => {
  const [reading, setReading] = useState({ current: 0, last: 0 });
  const [wide, setWide] = useState(true);

  useEffect(() => {
    const query = getWindow().matchMedia(tocWideQuery);
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const page = getDocument();
    const view = getWindow();
    const article = page.getElementById("post-article");
    if (!article) return;
    const nodes = headings.map(({ id }) => page.getElementById(id));
    const first = nodes.find((node) => node !== null);
    if (!first) return;
    let frame = 0;
    let offset = 0;
    const update = () => {
      frame = 0;
      const atEnd =
        view.scrollY > 0 &&
        view.scrollY + view.innerHeight >=
          page.documentElement.scrollHeight - 1;
      let current = 0;
      let last = 0;
      for (const [index, node] of nodes.entries()) {
        if (!node) continue;
        const top = node.getBoundingClientRect().top;
        if (top <= offset + 1) current = index;
        if (top < view.innerHeight) last = index;
      }
      if (atEnd) current = last = headings.length - 1;
      setReading((previous) =>
        previous.current === current && previous.last === last
          ? previous
          : { current, last },
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const measure = () => {
      offset = parseFloat(view.getComputedStyle(first).scrollMarginTop);
      schedule();
    };
    const restoreHash = () => {
      const target = nodes.find(
        (node) =>
          node && `#${encodeURIComponent(node.id)}` === view.location.hash,
      );
      target?.scrollIntoView({ behavior: "instant" });
      schedule();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(article);
    const offScroll = onWindowEvent("scroll", schedule, { passive: true });
    const offResize = onWindowEvent("resize", measure);
    const offPopstate = onWindowEvent("popstate", restoreHash);
    measure();
    restoreHash();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      offScroll();
      offResize();
      offPopstate();
    };
  }, [headings]);
  return { ...reading, wide };
};

export const useCompactToc = () => {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const keyboard = useRef(false);
  const [open, setOpen] = useState(false);
  const cancel = () => clearTimeout(timer.current);
  const show = (focus: boolean) => {
    cancel();
    keyboard.current = focus;
    setOpen(true);
  };
  const close = () => {
    cancel();
    if (root.current?.contains(root.current.ownerDocument.activeElement))
      trigger.current?.focus({ preventScroll: true });
    setOpen(false);
  };
  useLayoutEffect(() => {
    if (open && keyboard.current) {
      root.current
        ?.querySelector<HTMLAnchorElement>('a[aria-current="location"]')
        ?.focus({ preventScroll: true });
    }
  }, [open]);
  useEffect(() => {
    const outside = onDocumentEvent("pointerdown", (event) => {
      if (
        event.target instanceof Node &&
        !root.current?.contains(event.target)
      ) {
        cancel();
        setOpen(false);
      }
    });
    const escape = onDocumentEvent("keydown", (event) => {
      if (event.key !== "Escape") return;
      cancel();
      if (!open) return;
      event.preventDefault();
      close();
    });
    return () => {
      cancel();
      outside();
      escape();
    };
  }, [open]);
  const enter = (event: ReactPointerEvent) => {
    cancel();
    if (!open && event.pointerType === "mouse")
      timer.current = setTimeout(() => show(false), 65);
  };
  const leave = (event: ReactPointerEvent) => {
    if (event.pointerType !== "mouse") return;
    cancel();
    if (
      !open ||
      event.clientX >= event.currentTarget.getBoundingClientRect().left
    )
      return;
    if (!root.current?.querySelector(":focus-visible"))
      timer.current = setTimeout(close, 150);
  };
  const blur = (event: FocusEvent) => {
    if (
      event.relatedTarget &&
      !event.currentTarget.contains(event.relatedTarget)
    ) {
      cancel();
      setOpen(false);
    }
  };
  return { root, trigger, open, show, close, enter, leave, blur, cancel };
};
