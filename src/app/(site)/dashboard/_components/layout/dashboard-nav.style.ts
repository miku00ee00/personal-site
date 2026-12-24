import * as stylex from "@stylexjs/stylex";

import { color } from "#site/design/tokens/color.stylex";
import { media, space } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

export const styles = stylex.create({
  sidebar: {
    display: "flex",
    flexDirection: { default: "column", [media.tablet]: "row" },
    alignItems: { default: "stretch", [media.tablet]: "center" },
    flexWrap: "wrap",
    flexShrink: 0,
    gap: space.xs,
    width: { default: "176px", [media.tablet]: "100%" },
    padding: { default: "12px", [media.tablet]: "8px" },
    backgroundColor: color.surfaceMuted,
    borderRightWidth: { default: 1, [media.tablet]: 0 },
    borderRightStyle: "solid",
    borderRightColor: color.line,
  },
  header: { display: "flex", alignItems: "center", gap: space.xs },
  back: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: space.xs,
    minHeight: "40px",
    minWidth: "32px",
    fontSize: font.large,
    fontWeight: font.semibold,
    color: { default: color.text, ":hover": color.accentText },
  },
  label: {
    display: { default: "inline", [media.tablet]: "none" },
  },
  nav: {
    order: { default: 0, [media.phone]: 1 },
    width: { default: "auto", [media.phone]: "100%" },
    justifyContent: { default: "flex-start", [media.phone]: "space-between" },
    display: "flex",
    flexDirection: { default: "column", [media.tablet]: "row" },
    gap: space.xs,
    marginTop: { default: space.xs, [media.tablet]: 0 },
  },
  link: {
    display: "flex",
    alignItems: "center",
    gap: space.sm,
    justifyContent: {
      default: "flex-start",
      [media.tablet]: "center",
    },
    minHeight: "44px",
    paddingInline: "10px",
    flexShrink: 0,
    color: { default: color.muted, ":hover": color.accentText },
    fontSize: "16px",
    fontWeight: font.medium,
  },
  current: { color: color.accentText },
  account: {
    display: "flex",
    flexDirection: { default: "column", [media.tablet]: "row" },
    alignItems: "flex-start",
    gap: space.xs,
    marginTop: { default: "auto", [media.tablet]: 0 },
    marginLeft: { default: 0, [media.tablet]: "auto" },
    paddingTop: { default: space.lg, [media.tablet]: 0 },
  },
});
