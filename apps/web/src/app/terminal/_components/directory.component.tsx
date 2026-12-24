import * as stylex from "@stylexjs/stylex";
import { LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useState, type MouseEvent } from "react";

import { ROUTES } from "#lib/shared/routes/routes.const";
import { paths } from "#lib/shared/terminal/location.helper";
import {
  ansi,
  terminalMedia as media,
} from "#terminal/design/tokens/terminal.stylex";

import { common } from "../_design/common.style";
import { branchPrefix, fileCount, type FileNode } from "../_lib/files.helper";

const heart = stylex.keyframes({
  from: { opacity: 0, transform: "translate(-50%, -35%) scale(0.6)" },
  "25%": { opacity: 1, transform: "translate(-50%, -120%) scale(1.15)" },
  to: { opacity: 0, transform: "translate(-50%, -245%) scale(0.9)" },
});

const tree = stylex.create({
  nav: { scrollPadding: "1em" },
  list: { listStyleType: "none" },
  row: {
    minHeight: { default: "var(--line)", [media.touch]: 36 },
    backgroundColor: ansi.background,
    filter: { default: null, ":focus-within": "invert(1) grayscale(1)" },
  },
  branch: {
    color: ansi.text,
    whiteSpace: "pre",
    flex: "none",
    userSelect: "none",
  },
  file: {
    minWidth: 0,
    justifyContent: "start",
    outlineStyle: { default: null, ":focus-visible": "none" },
    textAlign: "left",
    whiteSpace: "pre",
  },
  expanded: { scrollMarginBottom: "var(--line)" },
  count: { flex: "none", marginInlineStart: "1ch", fontWeight: 400 },
  icon: {
    display: "inline-grid",
    placeItems: "center",
    flex: "none",
    width: { default: "3ch", [media.narrow]: 32 },
    minWidth: { default: null, [media.touch]: 38 },
    marginInlineStart: "0.5ch",
    textDecorationLine: "none",
  },
  push: { marginInlineStart: "auto" },
  jump: { color: { default: ansi.cyan, ":hover": ansi.text } },
  like: {
    position: "relative",
    color: { default: ansi.red, ":hover": ansi.text },
  },
  heart: {
    position: "absolute",
    pointerEvents: "none",
    animationName: heart,
    animationDuration: "0.52s",
    animationTimingFunction: "ease-out",
    animationFillMode: "both",
  },
  newFile: { color: ansi.yellow },
  summary: { marginTop: "var(--line)" },
});

const Jump = ({
  href,
  locked,
  login,
  current,
}: Readonly<{
  href: string;
  locked?: boolean;
  login?: () => void;
  current?: string;
}>) => {
  if (current)
    return <span {...stylex.props(common.dim, tree.push)}>[{current}]</span>;
  if (locked)
    return (
      <button
        type="button"
        title="Sign in"
        aria-label={`Sign in to open ${href}`}
        onClick={login}
        {...stylex.props(common.control, tree.icon, common.dim, tree.push)}
      >
        <LockKeyhole size="1em" aria-hidden />
      </button>
    );
  const props = {
    href,
    title: href,
    target: "_top",
    "aria-label": `Open ${href}`,
    ...stylex.props(common.control, tree.icon, tree.jump, tree.push),
  };
  return ROUTES.FILES.some((path) => path === href) ? (
    <a {...props}>↗</a>
  ) : (
    <Link prefetch={false} {...props}>
      ↗
    </Link>
  );
};

const Like = ({ like }: Readonly<{ like: () => Promise<number | null> }>) => {
  const [hearts, setHearts] = useState<{ id: number; x: number; y: number }[]>(
    [],
  );
  const send = async (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.detail ? event.clientX - rect.left : rect.width / 2;
    const y = event.detail ? event.clientY - rect.top : rect.height / 2;
    const id = await like();
    if (
      id !== null &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setHearts((current) => [...current, { id, x, y }]);
    }
  };
  return (
    <button
      type="button"
      data-like
      {...stylex.props(common.control, tree.icon, tree.like, tree.push)}
      aria-label="Like this site"
      onClick={send}
    >
      ♥
      {hearts.map(({ id, x, y }) => (
        <span
          key={id}
          {...stylex.props(tree.heart)}
          style={{ left: x, top: y }}
          aria-hidden
          onAnimationEnd={() =>
            setHearts((current) => current.filter((heart) => heart.id !== id))
          }
        >
          ♥
        </span>
      ))}
    </button>
  );
};

type TreeProps = Readonly<{
  items: readonly FileNode[];
  expanded: readonly string[];
  open: (entry: FileNode) => void;
  like: () => Promise<number | null>;
  more: () => void;
  loading: boolean;
  admin: boolean;
  embedded: boolean;
  login: () => void;
  shell: () => void;
}>;
const Tree = ({
  items,
  indent = "",
  ...actions
}: TreeProps & { indent?: string }) => (
  <ul {...stylex.props(tree.list)}>
    {items.map((item, index) => {
      const expanded = actions.expanded.includes(item.key);
      const locked = !actions.admin && item.href === ROUTES.DASHBOARD_ROOT;
      const terminal = item.href === ROUTES.TERMINAL;
      const current =
        terminal && !actions.embedded
          ? "here"
          : item.kind === "auth" && actions.admin
            ? "admin"
            : undefined;
      const newNote = item.key === paths.newNote;
      const children = item.kind === "directory" ? item.children : undefined;
      const count = item.count ?? children?.length;
      const prefix = branchPrefix(indent, index === items.length - 1);
      const pageable =
        item.key === "guestbook" &&
        children &&
        children.length - 1 < (item.count ?? 0);
      const label = (
        <>
          <span {...stylex.props(common.ellipsis)} title={item.name}>
            {item.name}
          </span>
          {count !== undefined && (
            <span {...stylex.props(common.dim, tree.count)}>
              {children ? `(${count})` : count.toLocaleString("en-US")}
            </span>
          )}
        </>
      );
      return (
        <li key={item.key}>
          <div
            data-tree-row
            {...stylex.props(common.row, tree.row)}
            data-file={item.key}
          >
            <span aria-hidden {...stylex.props(tree.branch)}>
              {prefix.line}
            </span>
            {item.kind !== "link" || terminal || locked ? (
              <button
                type="button"
                {...stylex.props(
                  common.control,
                  common.row,
                  tree.file,
                  children && common.blue,
                  expanded && tree.expanded,
                  newNote && tree.newFile,
                )}
                aria-expanded={children ? expanded : undefined}
                onClick={() => {
                  if (terminal) actions.shell();
                  else if (locked) actions.login();
                  else actions.open(item);
                }}
              >
                {newNote && <span aria-hidden>+ </span>}
                {label}
              </button>
            ) : (
              <span {...stylex.props(common.row, tree.file)}>{label}</span>
            )}
            {item.key === paths.likes && <Like like={actions.like} />}
            {item.href && (
              <Jump
                href={item.href}
                locked={locked}
                login={actions.login}
                current={current}
              />
            )}
          </div>
          {children && expanded && (
            <>
              {children.length ? (
                <Tree {...actions} indent={prefix.child} items={children} />
              ) : (
                <div {...stylex.props(common.row, tree.row, common.dim)}>
                  <span {...stylex.props(tree.branch)} aria-hidden>
                    {prefix.child}└──{" "}
                  </span>
                  (empty)
                </div>
              )}
              {pageable && (
                <div
                  data-tree-row
                  data-file="more"
                  {...stylex.props(common.row, tree.row)}
                >
                  <span {...stylex.props(tree.branch)} aria-hidden>
                    {prefix.child}{" "}
                  </span>
                  <button
                    type="button"
                    {...stylex.props(common.control, tree.newFile)}
                    disabled={actions.loading}
                    onClick={actions.more}
                  >
                    {actions.loading ? "Reading…" : "Load more notes"}
                  </button>
                </div>
              )}
            </>
          )}
        </li>
      );
    })}
  </ul>
);

export const DirectoryTree = (props: TreeProps) => (
  <nav aria-label="Route directory" {...stylex.props(common.scroll, tree.nav)}>
    <div data-tree-row data-file="/" {...stylex.props(common.row, tree.row)}>
      <strong {...stylex.props(common.blue)}>/</strong>
      <Jump href={ROUTES.HOME} />
    </div>
    <Tree {...props} />
    <div {...stylex.props(tree.summary)}>
      {fileCount(props.items, props.expanded)}
    </div>
  </nav>
);
