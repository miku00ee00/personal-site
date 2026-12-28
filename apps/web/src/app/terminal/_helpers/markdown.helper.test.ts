import { expect, test } from "vitest";

import { terminalMarkdown } from "./markdown.helper";

test("terminal Markdown preserves hierarchy, inline styles and literal code", () => {
  const result = terminalMarkdown([
    { type: "heading", props: { level: 2 }, content: "随笔" },
    {
      type: "numberedListItem",
      props: { start: 3 },
      content: "Third",
      children: [
        { type: "checkListItem", props: { checked: true }, content: "Done" },
      ],
    },
    {
      type: "numberedListItem",
      content: [{ type: "text", text: "Fourth", styles: { bold: true } }],
    },
    { type: "codeBlock", props: { language: "md" }, content: "```" },
    { type: "quote", content: "1\n2" },
  ]);
  expect(result.map(({ text }) => text)).toEqual([
    "## 随笔",
    "3. Third",
    "  - [x] Done",
    "4. **Fourth**",
    "````md\n```\n````",
    "> 1\n> 2",
  ]);
});

test("only authored images produce previews, including inside a column", () => {
  const url = "https://example.com/photo.jpg";
  const caption = "夜";
  const source = `![${caption}](${url})`;
  const result = terminalMarkdown([
    { type: "paragraph", content: source },
    {
      type: "columnList",
      children: [
        {
          type: "column",
          children: [
            {
              type: "image",
              props: {
                url,
                caption,
                intrinsicWidth: 320,
                intrinsicHeight: 480,
              },
            },
          ],
        },
        {
          type: "column",
          children: [
            { type: "image", props: { url: "mailto:test@example.com" } },
          ],
        },
      ],
    },
  ]);
  expect(result[0].image).toBeUndefined();
  expect(result[1]).toMatchObject({
    text: source,
    image: { url, alt: caption, width: 320, height: 480 },
  });
  expect(result[2].image).toBeUndefined();
});
