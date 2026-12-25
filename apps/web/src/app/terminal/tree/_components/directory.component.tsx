import * as stylex from "@stylexjs/stylex";
import { LockKeyhole } from "lucide-react";
import type { Ref } from "react";

import { ROUTES } from "#lib/shared/routes/routes.const";
import { paths } from "#lib/shared/terminal/location.helper";
import { common } from "#terminal/design/common.style";
import {
  ansi,
  terminalMedia as media,
} from "#terminal/design/tokens/terminal.stylex";
import type { Directory, FileNode } from "#terminal/helpers/files.helper";

import { Counter } from "./counter.component";
import { row } from "./row.style";
import type { TreeRow } from "./rows.helper";
import type { useTreeKeys } from "./tree-keys.hook";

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
  expanded: { scrollMarginBottom: "var(--line)" },
  jump: { color: { default: ansi.cyan, ":hover": ansi.text } },
  newFile: { color: ansi.yellow },
  summary: { marginTop: "var(--line)" },
});

const Jump = ({
  ref,
  href,
  locked,
  login,
  current,
}: Readonly<{
  ref?: Ref<HTMLAnchorElement>;
  href: string;
  locked?: boolean;
  login?: () => void;
  current?: string;
}>) => {
  if (current)
    return <span {...stylex.props(common.dim, row.push)}>[{current}]</span>;
  if (locked)
    return (
      <button
        type="button"
        title="Sign in"
        aria-label={`Sign in to open ${href}`}
        onClick={login}
        {...stylex.props(common.control, row.icon, common.dim, row.push)}
      >
        <LockKeyhole size="1em" aria-hidden />
      </button>
    );
  return (
    <a
      ref={ref}
      href={href}
      title={href}
      target="_top"
      aria-label={`Open ${href}`}
      {...stylex.props(common.control, row.icon, tree.jump, row.push)}
    >
      ↗
    </a>
  );
};

type TreeProps = Readonly<{
  items: readonly TreeRow[];
  stats: Directory["stats"];
  controls: ReturnType<typeof useTreeKeys>;
  open: (entry: FileNode) => void;
  more: () => void;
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
    {items.map(({ file: item, children, count, nextNote }, index) => {
      const expanded = children !== undefined;
      const locked = !actions.admin && item.href === ROUTES.DASHBOARD_ROOT;
      const terminal = item.href === ROUTES.TERMINAL;
      const current =
        terminal && !actions.embedded
          ? "here"
          : item.kind === "auth" && actions.admin
            ? "admin"
            : undefined;
      const newNote = item.key === paths.newNote;
      const last = index === items.length - 1;
      const prefix = indent + (last ? "    " : "│   ");
      const button = item.kind !== "link" || terminal || locked;
      const ref = actions.controls.register(item.key);
      const label = (
        <>
          <span {...stylex.props(common.ellipsis)} title={item.name}>
            {item.name}
          </span>
          {count !== undefined && (
            <span {...stylex.props(common.dim, row.count)}>({count})</span>
          )}
        </>
      );
      return (
        <li key={item.key}>
          <div
            data-tree-row
            {...stylex.props(common.row, tree.row)}
            data-file={item.key}
            onFocus={() => actions.controls.select(item.key)}
          >
            <span aria-hidden {...stylex.props(tree.branch)}>
              {indent}
              {last ? "└── " : "├── "}
            </span>
            {item.key === paths.likes || item.key === paths.views ? (
              <Counter
                ref={ref}
                name={item.key}
                snapshot={actions.stats}
                open={() => actions.open(item)}
              />
            ) : button ? (
              <button
                ref={ref}
                type="button"
                {...stylex.props(
                  common.control,
                  common.row,
                  row.file,
                  item.kind === "directory" && common.blue,
                  expanded && tree.expanded,
                  newNote && tree.newFile,
                )}
                aria-expanded={item.kind === "directory" ? expanded : undefined}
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
              <span {...stylex.props(common.row, row.file)}>{label}</span>
            )}
            {item.href && (
              <Jump
                ref={button ? undefined : ref}
                href={item.href}
                locked={locked}
                login={actions.login}
                current={current}
              />
            )}
          </div>
          {children && (
            <>
              {children.length ? (
                <Tree {...actions} indent={prefix} items={children} />
              ) : (
                <div {...stylex.props(common.row, tree.row, common.dim)}>
                  <span {...stylex.props(tree.branch)} aria-hidden>
                    {prefix}└──{" "}
                  </span>
                  (empty)
                </div>
              )}
              {nextNote && (
                <div
                  data-tree-row
                  key={nextNote}
                  onFocus={() => actions.controls.select("more")}
                  data-file="more"
                  {...stylex.props(common.row, tree.row)}
                >
                  <span {...stylex.props(tree.branch)} aria-hidden>
                    {prefix}{" "}
                  </span>
                  <button
                    type="button"
                    {...stylex.props(common.control, tree.newFile)}
                    ref={actions.controls.register("more")}
                    onClick={() => {
                      actions.controls.select(nextNote);
                      actions.more();
                    }}
                  >
                    Load more notes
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

export const DirectoryTree = ({
  summary,
  ...props
}: TreeProps & { summary: string }) => (
  <nav
    ref={props.controls.nav}
    aria-label="Route directory"
    {...stylex.props(common.scroll, tree.nav)}
  >
    <div
      data-tree-row
      data-file="/"
      onFocus={() => props.controls.select("/")}
      {...stylex.props(common.row, tree.row)}
    >
      <strong {...stylex.props(common.blue)}>/</strong>
      <Jump ref={props.controls.register("/")} href={ROUTES.HOME} />
    </div>
    <Tree {...props} />
    <div {...stylex.props(tree.summary)}>{summary}</div>
  </nav>
);
