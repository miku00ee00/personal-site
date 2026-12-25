import * as stylex from "@stylexjs/stylex";

import { terminalMedia as media } from "#terminal/design/tokens/terminal.stylex";

export const row = stylex.create({
  file: {
    minWidth: 0,
    justifyContent: "start",
    outlineStyle: { default: null, ":focus-visible": "none" },
    textAlign: "left",
    whiteSpace: "pre",
  },
  count: { flex: "none", marginInlineStart: "1ch", fontWeight: 400 },
  icon: {
    display: "inline-grid",
    placeItems: "center",
    flex: "none",
    width: { default: "3ch", [media.narrow]: 32 },
    minWidth: { default: null, [media.touch]: 38 },
    marginInlineStart: "0.5ch",
    textDecorationLine: "none",
  },
  push: { marginInlineStart: "auto" },
});
