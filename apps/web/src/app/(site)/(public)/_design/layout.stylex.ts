import * as stylex from "@stylexjs/stylex";

const wideWidth = "1200px";
export const deskWideQuery = `(min-width: ${wideWidth})`;

export const deskMedia = stylex.defineConsts({
  wide: `@media ${deskWideQuery}`,
  wideShort: `@media ${deskWideQuery} and (max-height: 700px)`,
  narrowShort: `@media (width < ${wideWidth}) and (max-height: 480px)`,
  compact: `@container desk (width < ${wideWidth})`,
});

export const siteLayout = stylex.defineConsts({
  minWidth: "320px",
  readingWidth: "768px",
  articleWidth: "734px",
});
