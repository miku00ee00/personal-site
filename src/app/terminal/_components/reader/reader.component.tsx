import * as stylex from "@stylexjs/stylex";
import Image from "next/image";
import {
  useCallback,
  useEffectEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { paths } from "#lib/shared/terminal/location.helper";
import {
  ansi,
  terminalMedia as media,
} from "#terminal/design/tokens/terminal.stylex";
import type { ReadableFile } from "#terminal/lib/files.helper";

import { common } from "../../_design/common.style";
import { useFileContent } from "../file-content.hook";
import { getGuestbookAvatarUrl } from "./guestbook-avatar.helper";
import { InlineImage, Markdown } from "./markdown.component";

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
  byline: {
    gap: "1.5ch",
    color: ansi.cyan,
    marginBottom: { default: "1ch", [media.short]: 0 },
  },
  time: { whiteSpace: "nowrap" },
  pager: { gap: { default: "1ch", [media.tiny]: "0.5ch" } },
  action: { minWidth: { default: "3ch", [media.tiny]: "2ch" } },
});

const Avatar = ({ username }: Readonly<{ username?: string }>) => {
  const [failed, setFailed] = useState(false);
  const url = getGuestbookAvatarUrl(username);
  return url && !failed ? (
    <Image
      src={url}
      width={28}
      height={28}
      alt=""
      unoptimized
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  ) : null;
};

export const Reader = ({
  file,
  author,
  close,
}: Readonly<{ file: ReadableFile; author: string; close: () => void }>) => {
  const { content, error, retry } = useFileContent(file);
  const pages = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(1);
  const [searching, setSearching] = useState(false);
  const [status, setStatus] = useState("");
  const query = useRef("");
  const match = useRef(0);
  const note = file.kind === "text" ? file.note : undefined;
  const readme = file.key === paths.readme;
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
    const matches: Range[] = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const pattern = new RegExp(RegExp.escape(term), "giu");
    while (walker.nextNode()) {
      const node = walker.currentNode;
      for (const result of (node.textContent ?? "").matchAll(pattern)) {
        const range = document.createRange();
        range.setStart(node, result.index);
        range.setEnd(node, result.index + result[0].length);
        matches.push(range);
      }
    }
    const selection = window.getSelection();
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
  const turn = useEffectEvent((event: KeyboardEvent) => {
    const element = pages.current;
    if (
      !element ||
      event.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.defaultPrevented
    )
      return;
    if (searching) {
      if (event.key === "Escape") {
        event.preventDefault();
        find("");
      }
      return;
    }
    const line = parseFloat(getComputedStyle(element).lineHeight);
    switch (event.key) {
      case "j":
      case "ArrowDown":
        element.scrollTop += line;
        break;
      case "k":
      case "ArrowUp":
        element.scrollTop -= line;
        break;
      case " ":
      case "ArrowRight":
      case "PageDown":
        element.scrollTop += element.clientHeight;
        break;
      case "b":
      case "ArrowLeft":
      case "PageUp":
        element.scrollTop -= element.clientHeight;
        break;
      case "g":
      case "Home":
        element.scrollTop = 0;
        break;
      case "G":
      case "End":
        element.scrollTop = element.scrollHeight;
        break;
      case "/":
        setSearching(true);
        break;
      case "n":
      case "N":
        find(query.current, event.key === "n" ? 1 : -1);
        break;
      case "q":
      case "Escape":
        close();
        break;
      default:
        return;
    }
    event.preventDefault();
  });
  useEffect(() => {
    const key = (event: KeyboardEvent) => turn(event);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <article {...stylex.props(styles.page)}>
      <div {...stylex.props(common.column, styles.reading)}>
        {note && (
          <div {...stylex.props(common.row, styles.byline)}>
            <Avatar username={note.githubUsername} />
            <b {...stylex.props(common.ellipsis)}>{note.name || "Anonymous"}</b>
            <time {...stylex.props(styles.time)}>{note.date.slice(0, 10)}</time>
          </div>
        )}
        <div
          {...stylex.props(common.scroll, styles.paper)}
          ref={pages}
          tabIndex={-1}
          onScroll={measure}
        >
          <div {...stylex.props(styles.content)}>
            {readme && (
              <h3 {...stylex.props(common.heading)}># Hello, I’m {author}.</h3>
            )}
            {note?.email && <p {...stylex.props(common.dim)}>{note.email}</p>}
            {note?.githubUsername && (
              <p {...stylex.props(common.dim)}>@{note.githubUsername}</p>
            )}
            {error ? (
              <button
                {...stylex.props(common.control)}
                type="button"
                onClick={retry}
              >
                Could not open. Retry
              </button>
            ) : Array.isArray(content) ? (
              <Markdown blocks={content} />
            ) : (
              <>
                {content !== undefined &&
                  file.kind === "public" &&
                  file.href.endsWith(".svg") && (
                    <InlineImage
                      url={file.href}
                      alt={file.name}
                      fallback={file.name}
                    />
                  )}
                <p>{content ?? "Reading…"}</p>
              </>
            )}
          </div>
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
                  onClick={() => {
                    const el = pages.current;
                    if (el) el.scrollTop -= el.clientHeight;
                  }}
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
                  onClick={() => {
                    const el = pages.current;
                    if (el) el.scrollTop += el.clientHeight;
                  }}
                >
                  →
                </button>
              </>
            )}
            {!error && content !== undefined && page === total - 1 && (
              <span {...stylex.props(common.inverse)}>(END)</span>
            )}
          </>
        )}
      </footer>
    </article>
  );
};
