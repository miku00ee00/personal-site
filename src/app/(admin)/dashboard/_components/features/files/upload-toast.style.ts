import * as stylex from "@stylexjs/stylex";

import { color, space } from "#design/tokens.stylex";

export const styles = stylex.create({
  list: { maxHeight: "min(35dvh, 240px)", overflowY: "auto" },
  row: { display: "flex", alignItems: "center", minWidth: 0 },
  details: { flexGrow: 1, minWidth: 0 },
  name: {
    flexGrow: 1,
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    overflow: "hidden",
  },
  status: {
    color: color.secondary,
    fontSize: "12px",
    fontVariantNumeric: "tabular-nums",
    flexShrink: 0,
    marginInline: space.xs,
  },
  error: {
    color: color.dangerText,
    fontSize: "12px",
    overflowWrap: "anywhere",
  },
});
