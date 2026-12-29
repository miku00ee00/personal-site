import * as stylex from "@stylexjs/stylex";

import { articleStyles as styles } from "./article.style";

const headingGap = (level: string | undefined) => {
  if (level === "2") return styles.sectionGap;
  if (level === "3") return styles.subsectionGap;
  if (level === "5" || level === "6") return styles.minorGap;
  return styles.headingGap;
};

const addClasses = (element: Element, className?: string) => {
  if (className) element.classList.add(...className.split(" "));
};

// Resolve sibling spacing within each BlockNote group, including nested lists.
const styleBlock = (block: HTMLElement) => {
  const selector = ":scope > .bn-block > [data-content-type]";
  const content = block.querySelector<HTMLElement>(selector);
  const { contentType: type, level } = content?.dataset ?? {};
  const previous = block.previousElementSibling;
  const adjacent = previous && previous.classList.contains("bn-block-outer");
  const before = adjacent
    ? previous.querySelector<HTMLElement>(selector)?.dataset.contentType
    : undefined;
  const heading = type === "heading";
  const inset = type === "codeBlock" || type === "table" || type === "quote";

  addClasses(
    block,
    stylex.props(
      styles.block,
      adjacent && styles.separated,
      adjacent && heading && headingGap(level),
      inset && styles.inset,
      before === "heading" &&
        (heading ? styles.adjacentHeadings : styles.afterHeading),
      before?.endsWith("ListItem") &&
        type?.endsWith("ListItem") &&
        styles.listGap,
    ).className,
  );
  if (content?.classList.contains("bn-block-content"))
    addClasses(
      content,
      stylex.props(
        styles.content,
        level === "3" && styles.levelThree,
        level === "4" && styles.levelFour,
      ).className,
    );
};

export const styleArticle = (root: HTMLElement) => {
  for (const block of root.querySelectorAll<HTMLElement>(".bn-block-outer"))
    styleBlock(block);

  const decorate = (selector: string, style: stylex.StyleXStyles) => {
    const { className } = stylex.props(style);
    for (const element of root.querySelectorAll(selector))
      addClasses(element, className);
  };
  decorate(".bn-block-content > p", styles.paragraph);
  decorate(
    ".bn-block-content > .bn-inline-content :is(strong, b)",
    styles.emphasis,
  );
  decorate(".bn-inline-content a", styles.link);
  decorate(".bn-inline-content code", styles.inlineCode);
  decorate('[data-content-type="heading"] > h2', [
    styles.heading,
    styles.section,
  ]);
  decorate(
    '[data-content-type="heading"] > :is(h3, h4, h5, h6)',
    styles.heading,
  );
  decorate(".bn-block-content blockquote", styles.quote);
  decorate('[data-content-type="table"] .tableWrapper', styles.tableWrapper);
  decorate('[data-content-type="table"] table', styles.table);
  decorate('[data-content-type="table"] td', styles.cell);
  decorate('[data-content-type="table"] th', [styles.cell, styles.emphasis]);
  decorate("[data-code-source] pre", styles.pre);
  decorate("[data-code-source] code", styles.source);
};
