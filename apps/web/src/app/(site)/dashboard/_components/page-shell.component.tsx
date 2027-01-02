import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";

import { color } from "#site/design/tokens/color.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { Stack } from "./stack.component";
const styles = stylex.create({
  root: {
    position: "relative",
    minWidth: 0,
    minHeight: 0,
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: "0%",
    overflow: "hidden",
  },
  header: {
    flexShrink: 0,
    paddingTop: "20px",
    paddingRight: "20px",
    paddingBottom: "20px",
    paddingLeft: "20px",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
    justifyContent: "space-between",
  },
  heading: {
    fontSize: font.heading,
    lineHeight: 1.5,
    fontWeight: font.bold,
    color: color.text,
  },
  content: {
    minWidth: 0,
    minHeight: 0,
    paddingTop: "20px",
    paddingRight: "20px",
    paddingBottom: "20px",
    paddingLeft: "20px",
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: "0%",
    overflow: "auto",
  },
});
type Props = Readonly<{
  title: string;
  actions: ReactNode;
  children: ReactNode;
}>;

export const PageShell = ({ title, actions, children }: Props) => (
  <Stack y xstyle={styles.root}>
    <Stack x xstyle={styles.header}>
      <h2 {...stylex.props(styles.heading)}>{title}</h2>
      <div>{actions}</div>
    </Stack>
    <Stack y xstyle={styles.content}>
      {children}
    </Stack>
  </Stack>
);
