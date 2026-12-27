"use client";

import * as stylex from "@stylexjs/stylex";
import { xor } from "es-toolkit";
import { useAtomValue } from "jotai";
import dynamic from "next/dynamic";
import { useState } from "react";

import { paths } from "#modules/routes/terminal/location.helper";
import { sendToDesk } from "#terminal/browser/desk.browser";
import { Header } from "#terminal/components/header/header.component";
import { deskAtom } from "#terminal/components/navigation/navigation.atom";
import {
  useProgramLocation,
  useTerminalNavigation,
} from "#terminal/components/navigation/navigation.hook";
import { Screensaver } from "#terminal/components/workspace/screensaver.component";
import { common } from "#terminal/design/common.style";
import { terminalMedia as media } from "#terminal/design/tokens/terminal.stylex";
import { useShortcuts } from "#terminal/hooks/shortcuts.hook";

import { DirectoryTree } from "./_components/directory-tree.component";
import type { TreeProps } from "./_components/tree.type";

const BirdGame = dynamic(
  () => import("#terminal/components/bird/bird-game.component"),
);

const styles = stylex.create({
  game: {
    containerType: "size",
    flexGrow: 1,
    display: "grid",
    placeItems: "center",
    minHeight: 0,
  },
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

const TreeGame = ({ exit }: { exit: () => void }) => {
  useShortcuts({ Escape: exit });
  return (
    <div {...stylex.props(common.column)}>
      <div {...stylex.props(styles.game)}>
        <BirdGame focusOnMount maxBoardHeight="calc(100cqh - 2em - 76px)" />
      </div>
      <button
        type="button"
        onClick={exit}
        {...stylex.props(common.control, common.inverse, styles.help)}
      >
        [Esc] Tree
      </button>
    </div>
  );
};

const Tree = (props: TreeProps) => {
  const terminal = useTerminalNavigation();
  const { expanded } = useProgramLocation("tree");
  const desk = useAtomValue(deskAtom);
  const [playing, setPlaying] = useState(false);
  const toggle = (key: string) => terminal.tree(xor(expanded, [key]));
  const shell = () => terminal.bash();
  const help = () => terminal.less(paths.help);
  const controls = {
    initialKey: expanded.at(-1) ?? paths.readme,
    toggle,
    help,
    shell,
    play: () => setPlaying(true),
    back: desk?.enlarged
      ? () => sendToDesk({ type: "terminal:toggle" })
      : undefined,
  };
  if (playing)
    return (
      <>
        <Header authenticated={props.authenticated} home title="bird" />
        <TreeGame exit={() => setPlaying(false)} />
      </>
    );
  return (
    <>
      <Header authenticated={props.authenticated} home title="tree" />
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
      <Screensaver />
    </>
  );
};

export default Tree;
