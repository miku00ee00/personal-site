import { expect, test } from "vitest";

import { buildOutline } from "./article-toc.helper";

test("groups skipped heading levels under the closest shallower heading", () => {
  const outline = buildOutline(
    [3, 5, 6, 4, 4, 2, 3].map((level, index) => ({
      id: String(index),
      text: "Repeated title",
      level,
    })),
  );
  expect(outline).toMatchObject([
    {
      index: 0,
      end: 5,
      children: [
        { index: 1, end: 3, children: [{ index: 2, end: 3 }] },
        { index: 3, end: 4 },
        { index: 4, end: 5 },
      ],
    },
    { index: 5, end: 7, children: [{ index: 6, end: 7 }] },
  ]);
});
