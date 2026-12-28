import * as stylex from "@stylexjs/stylex";
import {
  type ReactNode,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { common } from "#terminal/design/common.style";
import { terminalMedia as media } from "#terminal/design/tokens/terminal.stylex";
import { useShortcuts } from "#terminal/hooks/shortcuts.hook";

const styles = stylex.create({
  page: {
    display: "grid",
    minWidth: 0,
    minHeight: 0,
    gridTemplateRows: "minmax(0, 1fr) auto",
    outlineStyle: "none",
  },
  reading: { paddingBlock: { default: "var(--line)", [media.short]: 4 } },
  paper: {
    containerName: "page",
    containerType: "size",
    minHeight: 0,
    flexGrow: "1",
    flexShrink: "1",
    flexBasis: "0%",
    outlineStyle: "none",
  },
  content: {
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
  },
  search: {
    minWidth: 0,
    flexGrow: "1",
    flexShrink: "1",
    flexBasis: "0%",
    display: "flex",
  },
  field: { flexGrow: "1", flexShrink: "1", flexBasis: "0%", minWidth: 0 },
  pager: { gap: { default: "1ch", [media.tiny]: "0.5ch" } },
  action: { minWidth: { default: "3ch", [media.tiny]: "2ch" } },
});

export const Reader = ({
  children,
  close,
}: Readonly<{
  children: ReactNode;
  close: () => void;
}>) => {
  const pages = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(1);
  const [searching, setSearching] = useState(false);
  const [status, setStatus] = useState("");
  const query = useRef("");
  const match = useRef(0);
  const measure = useCallback(() => {
    const element = pages.current;
    if (!element?.clientHeight) return;
    const height = element.clientHeight;
    const count = Math.max(1, Math.ceil(element.scrollHeight / height));
    setTotal(count);
    const end = element.scrollHeight - element.scrollTop <= height + 1;
    setPage(end ? count - 1 : Math.floor(element.scrollTop / height));
  }, []);
  useLayoutEffect(() => {
    const element = pages.current;
    if (!element) return;
    element.focus({ preventScroll: true });
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    return () => observer.disconnect();
  }, [measure]);
  const find = (term: string, step = 0) => {
    const element = pages.current;
    if (!element) return;
    setSearching(false);
    element.focus({ preventScroll: true });
    if (!term) return;
    query.current = term;
    const page = element.ownerDocument;
    const matches: Range[] = [];
    const walker = page.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const pattern = new RegExp(RegExp.escape(term), "giu");
    while (walker.nextNode()) {
      const node = walker.currentNode;
      for (const result of (node.textContent ?? "").matchAll(pattern)) {
        const range = page.createRange();
        range.setStart(node, result.index);
        range.setEnd(node, result.index + result[0].length);
        matches.push(range);
      }
    }
    const selection = page.getSelection();
    selection?.removeAllRanges();
    if (!matches.length) {
      setStatus("Pattern not found");
      return;
    }
    match.current = step
      ? (match.current + step + matches.length) % matches.length
      : 0;
    const range = matches[match.current];
    selection?.addRange(range);
    element.scrollTop +=
      range.getBoundingClientRect().top -
      element.getBoundingClientRect().top -
      element.clientHeight / 3;
    setStatus(`${match.current + 1}/${matches.length}`);
  };
  const scroll = (direction: number, byPage = false) => {
    const element = pages.current;
    if (!element) return;
    const step = byPage
      ? element.clientHeight
      : parseFloat(getComputedStyle(element).lineHeight);
    element.scrollTop += direction * step;
  };
  const down = () => scroll(1);
  const up = () => scroll(-1);
  const next = () => scroll(1, true);
  const previous = () => scroll(-1, true);
  const top = () => pages.current?.scrollTo(0, 0);
  const end = () => {
    const element = pages.current;
    if (element) element.scrollTop = element.scrollHeight;
  };
  useShortcuts(
    searching
      ? { Escape: () => find("") }
      : {
          j: down,
          ArrowDown: down,
          k: up,
          ArrowUp: up,
          " ": next,
          ArrowRight: next,
          PageDown: next,
          b: previous,
          ArrowLeft: previous,
          PageUp: previous,
          g: top,
          Home: top,
          G: end,
          End: end,
          "/": () => setSearching(true),
          n: () => find(query.current, 1),
          N: () => find(query.current, -1),
          q: close,
          Escape: close,
        },
  );
  return (
    <article {...stylex.props(styles.page)}>
      <div {...stylex.props(common.column, styles.reading)}>
        <div
          {...stylex.props(common.scroll, styles.paper)}
          ref={pages}
          tabIndex={-1}
          onScroll={measure}
        >
          <div {...stylex.props(styles.content)}>{children}</div>
        </div>
      </div>
      <footer {...stylex.props(common.row, styles.pager)}>
        <button
          type="button"
          aria-label="Close reader"
          {...stylex.props(common.control, styles.action)}
          onClick={close}
        >
          [q] Back
        </button>
        {searching ? (
          <form
            {...stylex.props(styles.search)}
            onSubmit={(event) => {
              event.preventDefault();
              find(event.currentTarget.querySelector("input")?.value ?? "");
            }}
          >
            /
            <input
              autoFocus
              name="query"
              aria-label="Find in file"
              autoComplete="off"
              {...stylex.props(common.input, styles.field)}
            />
          </form>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setSearching(true)}
              {...stylex.props(common.control, common.dim)}
            >
              [/] Find
            </button>
            {status && (
              <span {...stylex.props(common.dim, common.ellipsis)}>
                {status}
              </span>
            )}
            {total > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous page"
                  {...stylex.props(common.control, styles.action)}
                  disabled={!page}
                  onClick={previous}
                >
                  ←
                </button>
                <output>
                  {page + 1}/{total}
                </output>
                <button
                  type="button"
                  aria-label="Next page"
                  {...stylex.props(common.control, styles.action)}
                  disabled={page === total - 1}
                  onClick={next}
                >
                  →
                </button>
              </>
            )}
            {page === total - 1 && (
              <span {...stylex.props(common.inverse)}>(END)</span>
            )}
          </>
        )}
      </footer>
    </article>
  );
};
