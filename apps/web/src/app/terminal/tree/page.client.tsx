"use client";

import * as stylex from "@stylexjs/stylex";
import { useAtom, useAtomValue } from "jotai";
import { useMemo } from "react";

import { paths } from "#lib/shared/terminal/location.helper";
import { notesShownAtom } from "#terminal/atoms/tree.atom";
import { sendToDesk } from "#terminal/browser/desk.browser";
import { Header } from "#terminal/components/header/header.component";
import { deskAtom } from "#terminal/components/navigation/navigation.atom";
import {
  useProgramLocation,
  useTerminalNavigation,
} from "#terminal/components/navigation/navigation.hook";
import { common } from "#terminal/design/common.style";
import { terminalMedia as media } from "#terminal/design/tokens/terminal.stylex";
import {
  type Directory,
  isReadable,
  type FileNode,
} from "#terminal/helpers/files.helper";

import { DirectoryTree } from "./_components/directory.component";
import { visibleTree } from "./_components/rows.helper";
import { useTreeKeys } from "./_components/tree-keys.hook";

const styles = stylex.create({
  footer: {
    paddingTop: "0.35em",
    marginTop: "auto",
    flex: "none",
    gap: { default: "2ch", [media.narrow]: "1ch" },
    fontSize: { default: "inherit", [media.narrow]: 12 },
  },
  help: { marginInlineStart: "auto" },
  tree: { paddingInline: "0.5ch", fontWeight: 700 },
  hideTiny: { display: { default: null, [media.tiny]: "none" } },
});

const Tree = ({
  admin,
  directory,
}: Readonly<{ admin: boolean; directory: Directory }>) => {
  const terminal = useTerminalNavigation();
  const { expanded } = useProgramLocation("tree");
  const [limit, setLimit] = useAtom(notesShownAtom);
  const { rows, keys, summary } = useMemo(
    () => visibleTree(directory.files, expanded, limit),
    [directory.files, expanded, limit],
  );
  const desk = useAtomValue(deskAtom);
  const open = (item: FileNode) => {
    if (item.kind === "directory") {
      terminal.tree(
        expanded.includes(item.key)
          ? expanded.filter((key) => key !== item.key)
          : [...expanded, item.key],
      );
    } else if (item.kind === "auth") terminal.auth();
    else if (isReadable(item)) {
      if (item.kind === "local") terminal.vim(item.key);
      else terminal.less(item.key);
    }
  };
  const shell = () => terminal.bash();
  const help = () => terminal.less(paths.help);
  const controls = useTreeKeys(keys, {
    expanded,
    items: directory.files,
    open,
    help,
    shell,
    back: desk?.enlarged
      ? () => sendToDesk({ type: "terminal:toggle" })
      : undefined,
  });
  return (
    <>
      <Header admin={admin} home title="tree -aF /" />
      <div {...stylex.props(common.column)}>
        <DirectoryTree
          items={rows}
          summary={summary}
          controls={controls}
          stats={directory.stats}
          admin={admin}
          embedded={Boolean(desk)}
          login={() => terminal.auth()}
          shell={shell}
          more={() => setLimit((count) => count + 50)}
          open={open}
        />
        <footer {...stylex.props(common.row, styles.footer)}>
          <span {...stylex.props(common.inverse, styles.tree)}>TREE</span>
          <span {...stylex.props(common.dim, styles.hideTiny)}>↑↓ Move</span>
          <span {...stylex.props(common.dim, common.optional)}>→ Open</span>
          <button
            type="button"
            {...stylex.props(common.control, common.green)}
            onClick={shell}
          >
            : Shell
          </button>
          <button
            type="button"
            {...stylex.props(common.control, common.dim, styles.help)}
            onClick={help}
          >
            ? Help
          </button>
        </footer>
      </div>
    </>
  );
};

export default Tree;
