import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";

import { media, space } from "#site/design/tokens/layout.stylex";

import { siteLayout } from "../../_design/layout.stylex";

const styles = stylex.create({
  root: {
    width: "100%",
    maxWidth: siteLayout.readingWidth,
    marginInline: "auto",
    paddingInline: { default: space.lg, [media.phone]: "40px" },
    paddingBlock: space.xxl,
  },
  article: {
    maxWidth: siteLayout.articleWidth,
    paddingInline: {
      default: space.lg,
      [media.phone]: "20px",
    },
    gridColumn: "2",
    minWidth: 0,
  },
});

export function ContentShell({
  as: Element = "section",
  id,
  children,
}: Readonly<{ as?: "section" | "article"; id?: string; children: ReactNode }>) {
  return (
    <Element
      id={id}
      {...stylex.props(styles.root, Element === "article" && styles.article)}
    >
      {children}
    </Element>
  );
}
