import * as stylex from "@stylexjs/stylex";

import { terminalMedia as media } from "#terminal/design/tokens/terminal.stylex";

export const row = stylex.create({
  trigger: {
    minWidth: 0,
    justifyContent: "start",
    outlineStyle: { default: null, ":focus-visible": "none" },
    textAlign: "left",
    whiteSpace: "pre",
  },
  count: { flex: "none", marginInlineStart: "1ch", fontWeight: 400 },
  action: {
    marginInlineStart: "auto",
    display: "inline-grid",
    placeItems: "center",
    flex: "none",
    width: { default: "3ch", [media.narrow]: 32 },
    minWidth: { default: null, [media.touch]: 38 },
    textDecorationLine: "none",
  },
});
