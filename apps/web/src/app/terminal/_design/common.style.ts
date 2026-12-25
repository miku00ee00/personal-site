import * as stylex from "@stylexjs/stylex";

import {
  ansi,
  terminalMedia as media,
} from "#terminal/design/tokens/terminal.stylex";

export const common = stylex.create({
  // Extend the scrollport to the bezel without moving the text.
  scroll: {
    marginInlineEnd: "calc(-1 * var(--inset))",
    paddingInlineEnd: "var(--inset)",
    overflowY: "auto",
    overflowX: "hidden",
    overscrollBehavior: "contain",
    scrollbarWidth: "thin",
    scrollbarColor: "#515151 transparent",
  },
  heading: { fontWeight: 700, color: ansi.cyan, marginBottom: "var(--line)" },
  headerAction: {
    minWidth: { default: "2ch", [media.narrow]: 23 },
    display: "grid",
    placeItems: "center",
    color: ansi.dim,
  },
  row: { display: "flex", alignItems: "center" },
  column: { display: "flex", flexDirection: "column", minHeight: 0 },
  ellipsis: {
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  optional: { display: { default: null, [media.narrow]: "none" } },
  dim: { color: ansi.dim },
  green: { color: ansi.green },
  blue: { color: ansi.blue, fontWeight: 700 },
  inverse: {
    backgroundColor: ansi.text,
    color: ansi.background,
    paddingInline: "0.6ch",
  },
  control: {
    minWidth: 0,
    outlineColor: "currentColor",
    cursor: { default: "pointer", ":disabled": "default" },
    opacity: { default: null, ":disabled": 0.4 },
    minHeight: { default: "var(--line)", [media.touch]: 36 },
    whiteSpace: "nowrap",
    textDecorationLine: { default: null, ":hover:not(:disabled)": "underline" },
    textUnderlineOffset: 3,
    outlineStyle: { default: null, ":focus-visible": "dashed" },
    outlineWidth: 1,
    outlineOffset: -1,
  },
  textAction: {
    flexShrink: 0,
    paddingInline: "0.6ch",
    outlineStyle: { default: null, ":focus-visible": "none" },
    textDecorationLine: {
      default: null,
      ":hover:not(:disabled)": "underline",
      ":focus-visible": "underline",
    },
  },
  input: {
    minWidth: 0,
    flexGrow: "1",
    flexShrink: "1",
    flexBasis: "0%",
    height: "100%",
    color: ansi.text,
    cursor: "text",
    fontSize: { default: "inherit", [media.touch]: 16 },
    outlineStyle: "none",
    "::placeholder": { color: ansi.dim, opacity: 0.86 },
  },
});

const spin = stylex.keyframes({ to: { transform: "translateX(-4ch)" } });

export const spinner = stylex.create({
  cell: {
    width: "1ch",
    overflow: "hidden",
    whiteSpace: "pre",
    color: ansi.green,
  },
  frames: {
    display: "block",
    animationName: {
      default: spin,
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    animationTimingFunction: "steps(4, end)",
    animationDuration: "480ms",
    animationIterationCount: "infinite",
  },
});
