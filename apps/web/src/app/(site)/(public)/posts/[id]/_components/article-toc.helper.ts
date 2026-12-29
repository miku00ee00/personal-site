import type { ArticleHeading } from "#site/helpers/article.helper";

export type Chapter = ArticleHeading & {
  index: number;
  end: number;
  children: Chapter[];
};

/** A chapter spans all following headings up to the next peer or ancestor. */
export const buildOutline = (headings: readonly ArticleHeading[]) => {
  const roots: Chapter[] = [];
  const stack: Chapter[] = [];
  headings.forEach((heading, index) => {
    let ancestor = stack.at(-1);
    while (ancestor && ancestor.level >= heading.level) {
      ancestor.end = index;
      stack.pop();
      ancestor = stack.at(-1);
    }
    const chapter = { ...heading, index, end: headings.length, children: [] };
    (ancestor?.children ?? roots).push(chapter);
    stack.push(chapter);
  });
  return roots;
};
