import * as stylex from "@stylexjs/stylex";
import { useMemo } from "react";

import { useRequiredContext } from "#hooks/required-context.hook";
import { common } from "#terminal/design/common.style";
import {
  ansi,
  terminalMedia as media,
} from "#terminal/design/tokens/terminal.stylex";

import { DirectoryContext } from "./directory-context.const";
import { renders } from "./renders";
import { directoryRows, summary } from "./rows.helper";
import { useTreeKeys } from "./tree-keys.hook";
import type { DirectoryTreeProps, NodeProps } from "./tree.type";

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
  summary: { marginTop: "var(--line)" },
});

const Node = (props: NodeProps) => {
  for (const renderNode of renders) {
    const result = renderNode(props);
    if (result) return result;
  }
  throw new Error(
    `No renderer found for "${props.node.key}" (${props.node.kind})`,
  );
};

export const DirectoryTree = ({ expanded, controls }: DirectoryTreeProps) => {
  const { files } = useRequiredContext(DirectoryContext);
  const rows = useMemo(() => directoryRows(files, expanded), [files, expanded]);
  const { nav, register, select } = useTreeKeys(rows, controls);
  return (
    <nav
      ref={nav}
      aria-label="Route directory"
      {...stylex.props(common.scroll, tree.nav)}
    >
      <ul {...stylex.props(tree.list)}>
        {rows.map(({ node, expanded: open, prefix, emptyPrefix }) => (
          <li key={node.key}>
            <div
              data-tree-row
              data-file={node.key}
              onFocus={() => select(node.key)}
              {...stylex.props(common.row, tree.row)}
            >
              <span aria-hidden {...stylex.props(tree.branch)}>
                {prefix}
              </span>
              <Node
                node={node}
                ref={register(node.key)}
                expanded={open}
                toggle={controls.toggle}
                play={controls.play}
              />
            </div>
            {emptyPrefix && (
              <div {...stylex.props(common.row, tree.row, common.dim)}>
                <span aria-hidden {...stylex.props(tree.branch)}>
                  {emptyPrefix}
                </span>
                (empty)
              </div>
            )}
          </li>
        ))}
      </ul>
      <div {...stylex.props(tree.summary)}>{summary(rows)}</div>
    </nav>
  );
};
