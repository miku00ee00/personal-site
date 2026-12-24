import * as stylex from "@stylexjs/stylex";

import { media, space } from "#site/design/tokens/layout.stylex";

import { siteLayout } from "../../_design/layout.stylex";

export const contentShellStyles = stylex.create({
  root: {
    width: "100%",
    maxWidth: siteLayout.readingWidth,
    marginInline: "auto",
    paddingInline: { default: space.lg, [media.phone]: "40px" },
    paddingBlock: space.xxl,
  },
});
