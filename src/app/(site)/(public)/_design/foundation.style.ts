import * as stylex from "@stylexjs/stylex";

import { color } from "#site/design/tokens/color.stylex";

export const foundation = stylex.create({
  focus: {
    outline: { default: "none", ":focus-visible": `2px solid ${color.focus}` },
    outlineOffset: "5px",
  },
  objectLink: { display: "block" },
  srOnly: {
    position: "absolute",
    width: "1px",
    height: "1px",
    padding: 0,
    margin: "-1px",
    overflow: "hidden",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
    borderWidth: 0,
    borderStyle: "solid",
  },
});
