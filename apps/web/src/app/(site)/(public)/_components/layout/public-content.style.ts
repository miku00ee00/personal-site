import * as stylex from "@stylexjs/stylex";

import { color } from "#site/design/tokens/color.stylex";
import { media, space } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";
export const contentStyles = stylex.create({
  title: {
    fontFamily: font.display,
    fontSize: "clamp(36px, 6vw, 56px)",
    fontWeight: font.regular,
    lineHeight: 1.2,
    marginBottom: space.lg,
    overflowWrap: "anywhere",
    outline: "none",
  },
  articleTitle: {
    fontSize: { default: "clamp(32px, 4.7vw, 42px)", [media.phone]: "30px" },
    lineHeight: 1.17,
    letterSpacing: "-0.02em",
    textWrap: "balance",
    marginBottom: space.md,
  },
  total: { color: color.text, fontWeight: font.semibold },
  description: { color: color.muted, lineHeight: 1.7, marginBottom: space.xl },
  date: {
    display: "block",
    fontFamily: font.mono,
    fontSize: font.small,
    color: color.muted,
    marginBottom: space.sm,
  },
  body: { lineHeight: 1.8, overflowWrap: "anywhere", minWidth: 0 },
});
