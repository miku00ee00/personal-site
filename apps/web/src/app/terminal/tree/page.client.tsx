"use client";

import * as stylex from "@stylexjs/stylex";
import { xor } from "es-toolkit";
import { useAtomValue } from "jotai";

import { paths } from "#modules/routes/terminal/location.helper";
import { sendToDesk } from "#terminal/browser/desk.browser";
import { Header } from "#terminal/components/header/header.component";
import { deskAtom } from "#terminal/components/navigation/navigation.atom";
import {
  useProgramLocation,
  useTerminalNavigation,
} from "#terminal/components/navigation/navigation.hook";
import { common } from "#terminal/design/common.style";
import { terminalMedia as media } from "#terminal/design/tokens/terminal.stylex";

import { DirectoryTree } from "./_components/directory-tree.component";
import type { TreeProps } from "./_components/tree.type";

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

const Tree = (props: TreeProps) => {
  const terminal = useTerminalNavigation();
  const { expanded } = useProgramLocation("tree");
  const desk = useAtomValue(deskAtom);
  const toggle = (key: string) => terminal.tree(xor(expanded, [key]));
  const shell = () => terminal.bash();
  const help = () => terminal.less(paths.help);
  const controls = {
    initialKey: expanded.at(-1) ?? paths.readme,
    toggle,
    help,
    shell,
    back: desk?.enlarged
      ? () => sendToDesk({ type: "terminal:toggle" })
      : undefined,
  };
  return (
    <>
      <Header authenticated={props.authenticated} home title="tree -aF /" />
      <div {...stylex.props(common.column)}>
        <DirectoryTree {...props} expanded={expanded} controls={controls} />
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
