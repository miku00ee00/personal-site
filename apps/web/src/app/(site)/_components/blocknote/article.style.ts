import * as stylex from "@stylexjs/stylex";

import { color } from "#site/design/tokens/color.stylex";
import { media, shape, space } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { codeColor } from "./code-block.stylex";

const wrapped = ":is([data-wrap] *)";

export const articleStyles = stylex.create({
  body: {
    marginTop: "44px",
    fontSize: { default: "17px", [media.phone]: "16px" },
    lineHeight: 1.75,
    color: "light-dark(#313137, #dedee3)",
  },
  block: { lineHeight: "inherit" },
  content: { padding: 0, minWidth: 0 },
  separated: { marginTop: "15px" },
  sectionGap: { marginTop: "46px" },
  subsectionGap: { marginTop: "36px" },
  headingGap: { marginTop: "30px" },
  minorGap: { marginTop: space.lg },
  adjacentHeadings: { marginTop: "18px" },
  afterHeading: { marginTop: "10px" },
  listGap: { marginTop: "5px" },
  inset: { marginTop: "21px", marginBottom: "21px" },
  paragraph: { textWrap: "pretty", minWidth: 0 },
  emphasis: { color: color.text, fontWeight: font.semibold },
  link: {
    color: color.accentText,
    textDecorationLine: "underline",
    textUnderlineOffset: "0.18em",
  },
  inlineCode: {
    fontFamily: font.mono,
    fontSize: "0.86em",
    fontWeight: font.regular,
    fontStyle: "normal",
    lineHeight: "normal",
    color: codeColor.keyword,
    paddingInline: "0.08em",
  },
  heading: {
    color: color.text,
    fontWeight: font.semibold,
    letterSpacing: "-0.02em",
    lineHeight: 1.32,
    textWrap: "balance",
  },
  section: {
    fontFamily: font.display,
    fontSize: "clamp(26px, 4vw, 30px)",
    fontWeight: font.regular,
    lineHeight: 1.24,
  },
  levelThree: { "--level": "1.27em" },
  levelFour: { "--level": "1.11em" },
  quote: {
    borderWidth: 0,
    borderStyle: "none",
    borderColor: "currentColor",
    paddingInline: space.sm,
    color: "inherit",
    fontStyle: "italic",
    fontSize: "1.17em",
    fontFamily: font.display,
    lineHeight: 1.5,
  },
  tableWrapper: { padding: 0, overflowX: "auto" },
  table: {
    minWidth: "100%",
    fontSize: font.control,
    lineHeight: 1.55,
    wordBreak: "normal",
    overflowWrap: "break-word",
  },
  cell: {
    minWidth: "9em",
    paddingBlock: "10px",
    paddingLeft: 0,
    paddingRight: space.md,
    borderWidth: 0,
    borderStyle: "none",
    borderColor: "currentColor",
    borderBottomWidth: shape.fine,
    borderBottomStyle: "solid",
    borderBottomColor: color.line,
    verticalAlign: "top",
  },
  pre: {
    padding: 0,
    fontSize: { default: font.control, [media.phone]: "13px" },
    fontVariantLigatures: "none",
    tabSize: 2,
    whiteSpace: { default: "pre", [wrapped]: "pre-wrap" },
    overflowWrap: { default: "normal", [wrapped]: "anywhere" },
    scrollbarWidth: "thin",
    scrollbarColor: `${color.line} transparent`,
  },
  source: {
    fontFamily: "inherit",
    fontSize: "inherit",
    fontWeight: "inherit",
    fontStyle: "inherit",
    lineHeight: "inherit",
  },
});
