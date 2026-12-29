"use client";
import * as stylex from "@stylexjs/stylex";
import { ChevronRight, X } from "lucide-react";
import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { ArticleHeading } from "#site/helpers/article.helper";

import { ViewportOverlay } from "../../../_components/layout/viewport-overlay.component";
import { foundation } from "../../../_design/foundation.style";
import { buildOutline, type Chapter } from "./article-toc.helper";
import { useArticleToc, useCompactToc } from "./article-toc.hook";
import { tocStyles as styles } from "./article-toc.style";

type OutlineProps = Readonly<{
  chapters: readonly Chapter[];
  current: number;
}>;

const Outline = ({
  chapters,
  current: reading,
  open = true,
  select,
}: OutlineProps & Readonly<{ open?: boolean; select?: () => void }>) => {
  const navigation = useRef<HTMLElement>(null);
  // Keep the outgoing list still while a section link scrolls the article.
  const [{ current, overrides }, setBranch] = useState({
    current: reading,
    overrides: new Set<string>(),
  });
  if (open && current !== reading) {
    setBranch({ current: reading, overrides: new Set() });
  }
  const toggle = (id: string) => {
    const next = new Set(overrides);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setBranch({ current, overrides: next });
  };
  useLayoutEffect(() => {
    if (!open) return;
    const reveal = () => {
      const nav = navigation.current;
      const active = nav?.querySelector('a[aria-current="location"]');
      if (!nav || !active) return;
      const row = active.getBoundingClientRect();
      const bounds = nav.getBoundingClientRect();
      if (row.top < bounds.top) nav.scrollTop += row.top - bounds.top - 8;
      else if (row.bottom > bounds.bottom)
        nav.scrollTop += row.bottom - bounds.bottom + 8;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    if (navigation.current) observer.observe(navigation.current);
    return () => observer.disconnect();
  }, [current, open]);
  const list = (items: readonly Chapter[], depth: number): ReactNode => (
    <ol
      {...stylex.props(depth > 0 && styles.nested, depth === 1 && styles.guide)}
    >
      {items.map(({ id, index, end, children, text }) => {
        const contains = current >= index && current < end;
        const expanded = children.length > 0 && contains !== overrides.has(id);
        const active = contains && (current === index || !expanded);
        return (
          <li key={id}>
            <div {...stylex.props(styles.row)}>
              <a
                href={`#${encodeURIComponent(id)}`}
                onClick={select}
                aria-current={active ? "location" : undefined}
                {...stylex.props(
                  styles.link,
                  contains && styles.ancestor,
                  active && styles.current,
                  active && depth > 0 && styles.indicator,
                )}
              >
                {text}
              </a>
              {children.length > 0 && (
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-label={`${expanded ? "Collapse" : "Expand"} ${text}`}
                  onClick={() => toggle(id)}
                  {...stylex.props(styles.disclosure)}
                >
                  <ChevronRight
                    size={15}
                    aria-hidden
                    {...stylex.props(styles.arrow, expanded && styles.down)}
                  />
                </button>
              )}
            </div>
            {expanded && list(children, depth + 1)}
          </li>
        );
      })}
    </ol>
  );
  return (
    <nav
      aria-label="Article sections"
      data-lenis-prevent
      ref={navigation}
      {...stylex.props(styles.nav)}
    >
      {list(chapters, 0)}
    </nav>
  );
};

type CompactProps = OutlineProps &
  Readonly<{
    headings: readonly ArticleHeading[];
    last: number;
  }>;

const CompactContents = ({
  headings,
  chapters,
  current,
  last,
}: CompactProps) => {
  const toc = useCompactToc();
  const id = useId();
  const peak = Math.round((current + last) / 2);
  return (
    <ViewportOverlay>
      <div
        ref={toc.root}
        data-article-toc
        data-expanded={toc.open}
        onPointerEnter={toc.enter}
        onPointerLeave={toc.leave}
        onPointerDownCapture={toc.cancel}
        onKeyDownCapture={toc.cancel}
        onBlur={toc.blur}
        {...stylex.props(styles.compact, toc.open && styles.engaged)}
      >
        <button
          ref={toc.trigger}
          type="button"
          aria-label="Open table of contents"
          aria-expanded={toc.open}
          aria-controls={id}
          tabIndex={toc.open ? -1 : 0}
          onClick={(event) => toc.show(event.detail === 0)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              toc.show(true);
            }
          }}
          {...stylex.props(
            foundation.focus,
            styles.rail(headings.length),
            styles.trigger,
            toc.open && styles.triggerHidden,
          )}
        />
        <div {...stylex.props(styles.track, toc.open && styles.trackOpen)}>
          <div
            aria-hidden
            {...stylex.props(
              styles.rail(headings.length),
              styles.marks,
              toc.open && styles.marksOpen,
            )}
          >
            {headings.map(({ id }, index) => {
              const visible = index >= current && index <= last;
              const strength = visible
                ? Math.exp(-((index - peak) ** 2) / (last - current + 1))
                : 0;
              return (
                <span
                  key={id}
                  data-visible={visible}
                  {...stylex.props(styles.mark(strength))}
                />
              );
            })}
          </div>
          <div
            id={id}
            inert={!toc.open}
            aria-hidden={!toc.open}
            data-lenis-prevent
            {...stylex.props(styles.panel, toc.open && styles.panelOpen)}
          >
            <div {...stylex.props(styles.heading)}>
              Contents
              <button
                type="button"
                aria-label="Close table of contents"
                onClick={toc.close}
                {...stylex.props(styles.close, foundation.focus)}
              >
                <X size={19} aria-hidden />
              </button>
            </div>
            <Outline
              chapters={chapters}
              current={current}
              open={toc.open}
              select={toc.close}
            />
          </div>
        </div>
      </div>
    </ViewportOverlay>
  );
};

export const ArticleToc = ({
  headings,
}: Readonly<{ headings: readonly ArticleHeading[] }>) => {
  const chapters = useMemo(() => buildOutline(headings), [headings]);
  const { current, last, wide } = useArticleToc(headings);
  if (!wide)
    return (
      <CompactContents
        headings={headings}
        chapters={chapters}
        current={current}
        last={last}
      />
    );
  return (
    <aside data-article-toc {...stylex.props(styles.sidebar)}>
      <div {...stylex.props(styles.heading)}>Contents</div>
      <Outline chapters={chapters} current={current} />
    </aside>
  );
};
