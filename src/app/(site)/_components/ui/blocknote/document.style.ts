import * as stylex from "@stylexjs/stylex";

import { color } from "#site/design/tokens/color.stylex";
import { shape, space } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { codeColor } from "./code-block.stylex";
export const blocknoteStyles = stylex.create({
  readonly: {
    "--cms-anchor-offset": `calc(${shape.header} + 24px)`,
    minHeight: 0,
    "--cms-heading-one": font.subtitle,
    "--cms-heading-two": font.large,
  },
  root: {
    minHeight: "200px",
    width: "100%",
    fontFamily: font.body,
    "--bn-colors-editor-text": color.text,
    "--bn-colors-editor-background": color.surface,
    "--bn-colors-menu-text": color.text,
    "--bn-colors-menu-background": color.surface,
    "--bn-colors-tooltip-text": color.inverse,
    "--bn-colors-tooltip-background": color.text,
    "--bn-colors-hovered-text": color.text,
    "--bn-colors-hovered-background": color.surfaceHover,
    "--bn-colors-selected-text": color.onAccent,
    "--bn-colors-selected-background": color.accent,
    "--bn-colors-disabled-text": color.muted,
    "--bn-colors-disabled-background": color.surfaceMuted,
    "--bn-colors-shadow": color.line,
    "--bn-colors-border": color.line,
    "--bn-colors-side-menu": color.muted,
    "--bn-border-radius": shape.control,
    "--bn-font-family": font.body,
    "--cms-code-font": font.mono,
    "--shiki-foreground": codeColor.text,
    "--shiki-background": color.surfaceMuted,
    "--shiki-token-constant": codeColor.number,
    "--shiki-token-string": codeColor.string,
    "--shiki-token-comment": codeColor.comment,
    "--shiki-token-keyword": codeColor.keyword,
    "--shiki-token-parameter": codeColor.text,
    "--shiki-token-function": codeColor.function,
    "--shiki-token-string-expression": codeColor.string,
    "--shiki-token-punctuation": codeColor.operator,
    "--shiki-token-link": codeColor.function,
    "--shiki-token-inserted": codeColor.string,
    "--shiki-token-deleted": codeColor.regex,
    "--cms-column-gap": space.sm,
  },
});
