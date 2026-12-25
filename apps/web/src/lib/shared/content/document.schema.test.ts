import { describe, expect, test } from "bun:test";

import {
  columnPercentages,
  resizeColumnCount,
  setColumnPercentage,
} from "./column-layout.helper";
import { contentSaveSchema, contentKindSchema } from "./content.schema";
import {
  documentText,
  documentTitle,
  migrateMediaRows,
} from "./document.helper";
import { documentSchema, type BlockDocument } from "./document.schema";
import { webUrlSchema } from "./link-metadata.schema";
import { postSaveSchema } from "./post.schema";
const sample: BlockDocument = [
  {
    id: "heading",
    type: "heading",
    props: { level: 2, textColor: "default" },
    content: [{ type: "text", text: "Hello 世界", styles: { bold: true } }],
    children: [],
  },
  {
    type: "bulletListItem",
    content: "Parent",
    children: [
      { type: "checkListItem", props: { checked: true }, content: "Child" },
    ],
  },
  {
    type: "table",
    content: {
      type: "tableContent",
      columnWidths: [120, 240],
      headerRows: 1,
      rows: [
        {
          cells: [
            {
              type: "tableCell",
              props: {
                colspan: 2,
                backgroundColor: "blue",
                textColor: "default",
                textAlignment: "left",
              },
              content: [{ type: "text", text: "A cell", styles: {} }],
            },
          ],
        },
      ],
    },
  },
  {
    type: "codeBlock",
    props: { language: "typescript" },
    content: [{ type: "text", text: "const answer = 42;", styles: {} }],
  },
  {
    type: "file",
    props: {
      url: "https://example.com/notes.pdf",
      name: "Notes.pdf",
      caption: "Attachment",
    },
  },
  {
    type: "image",
    props: {
      url: "https://example.com/photo.webp",
      previewWidth: 450,
      showPreview: true,
      caption: "Photo",
    },
  },
];
describe("BlockNote content boundaries", () => {
  test("preserves nested blocks, styles, table cells, code, and attachments", () => {
    const parsed = documentSchema.parse(sample);
    expect(parsed).toEqual(sample);
    expect(documentSchema.parse(JSON.parse(JSON.stringify(parsed)))).toEqual(
      parsed,
    );
    expect(documentText(parsed)).toContain("Hello 世界");
    expect(documentText(parsed)).toContain("A cell");
    expect(documentText(parsed)).toContain("Notes.pdf");
    expect(documentText(parsed)).not.toContain("https://example.com");
  });
  test("uses BlockNote's built-in blocks, attributes and content rules", () => {
    const content: BlockDocument = [
      {
        type: "toggleListItem",
        content: "Details",
        children: [{ type: "divider" }],
      },
    ];
    expect(documentSchema.parse(content)).toEqual(content);
    for (const block of [
      { type: "heading", props: { level: 9 } },
      { type: "heading", content: false },
      { type: "image", props: { previewWidth: -1 } },
      { type: "image", content: "Invalid caption" },
      {
        type: "paragraph",
        content: [{ type: "text", text: "Hello", styles: { unknown: true } }],
      },
      { type: "paragraph", children: [{ type: "unknown" }] },
      { type: "table", content: { type: "tableContent", rows: [] } },
      {
        type: "table",
        content: {
          type: "tableContent",
          headerCols: 5001,
          rows: [{ cells: ["A"] }],
        },
      },
    ])
      expect(documentSchema.safeParse([block]).success).toBe(false);
  });
  test("rejects executable links inside nested table cells", () => {
    const link = {
      type: "link",
      href: "javascript:alert(1)",
      content: "Click",
    };
    const table = {
      type: "table",
      content: { type: "tableContent", rows: [{ cells: [[link]] }] },
    };
    expect(
      documentSchema.safeParse([{ type: "quote", children: [table] }]).success,
    ).toBe(false);
    link.href = "https://example.com";
    expect(documentSchema.safeParse([table]).success).toBe(true);
  });
  test("rejects unsupported blocks and executable URLs", () => {
    expect(
      documentSchema.safeParse([{ type: "legacyDirective" }]).success,
    ).toBe(false);
    expect(
      documentSchema.safeParse([
        { type: "image", props: { url: "javascript:alert(1)" } },
      ]).success,
    ).toBe(false);
    expect(
      documentSchema.safeParse([
        {
          type: "paragraph",
          content: [{ type: "link", href: "data:text/html,evil", content: [] }],
        },
      ]).success,
    ).toBe(false);
  });
  test("thoughts allow empty documents while posts require a top-level title", () => {
    const base = {
      status: "show",
      published_at: "2026-09-13T00:00:00Z",
    };
    for (const content of [
      [],
      [{ type: "paragraph", content: "   " }],
      [{ type: "image", props: { url: "" } }],
      [{ type: "heading", content: "   " }],
      [
        {
          type: "paragraph",
          children: [{ type: "heading", content: "Nested" }],
        },
      ],
      [{ type: "paragraph", content: "A small moment" }],
      [{ type: "image", props: { url: "https://example.com/photo.webp" } }],
    ]) {
      expect(contentSaveSchema.parse({ ...base, content })).not.toHaveProperty(
        "title",
      );
      expect(documentTitle(documentSchema.parse(content))).toBe("");
      expect(postSaveSchema.safeParse({ ...base, content }).success).toBe(
        false,
      );
    }
    expect(
      documentTitle(
        contentSaveSchema.parse({
          ...base,
          content: [{ type: "heading", content: "Optional thought title" }],
        }).content,
      ),
    ).toBe("Optional thought title");
  });
  test("validates content type metadata and preserves original-language text", () => {
    const input = {
      title: "文章",
      content: sample,
      status: "hide",
      published_at: "2026-09-13T00:00:00Z",
    };
    expect(contentKindSchema.safeParse("events").success).toBe(false);
    expect(
      contentSaveSchema.safeParse({ ...input, status: "draft" }).success,
    ).toBe(false);
    expect(contentSaveSchema.safeParse({ ...input, content: {} }).success).toBe(
      false,
    );
    expect(contentSaveSchema.parse(input)).not.toHaveProperty("title");
    expect(documentTitle(contentSaveSchema.parse(input).content)).toBe(
      "Hello 世界",
    );
    const longTitle = "x".repeat(501);
    expect(
      postSaveSchema.parse({
        ...input,
        content: [{ type: "heading", content: longTitle }],
      }).title,
    ).toBe(longTitle);
    expect(
      contentSaveSchema.safeParse({ ...input, published_at: "invalid" })
        .success,
    ).toBe(false);
  });
});

describe("media rows and link cards", () => {
  test("round trips mixed rows and draft link cards", () => {
    const source: BlockDocument = [
      {
        type: "mediaRow",
        props: { columns: 3 },
        children: [
          { type: "image", props: { url: "https://example.com/photo.png" } },
          {
            type: "linkCard",
            props: {
              url: "https://example.com",
              title: "Example",
              description: "A useful website",
            },
          },
          { type: "audio", props: { url: "https://example.com/audio.mp3" } },
        ],
      },
    ];
    expect(documentSchema.parse(JSON.parse(JSON.stringify(source)))).toEqual(
      source,
    );
    expect(documentText(source)).toContain("A useful website");
    const draft: BlockDocument = [{ type: "linkCard", props: { url: "" } }];
    expect(documentSchema.parse(draft)).toEqual(draft);
  });
  test("invalid or empty pasted text fails URL validation without throwing", () => {
    for (const text of ["", "notes", "https://", "javascript:alert(1)"])
      expect(webUrlSchema.safeParse(text).success).toBe(false);
  });
  test("rejects nested rows, text children, unsupported columns and unsafe card URLs", () => {
    for (const children of [
      [{ type: "paragraph", content: "Text" }],
      [{ type: "mediaRow", children: [] }],
    ]) {
      expect(
        documentSchema.safeParse([{ type: "mediaRow", children }]).success,
      ).toBe(false);
    }
    expect(
      documentSchema.safeParse([
        { type: "mediaRow", props: { columns: 4 }, children: [] },
      ]).success,
    ).toBe(false);
    for (const props of [
      { url: "javascript:alert(1)" },
      { url: "https://example.com", image: "javascript:alert(1)" },
    ]) {
      expect(
        documentSchema.safeParse([{ type: "linkCard", props }]).success,
      ).toBe(false);
    }
  });
});

describe("native columns", () => {
  test("migrates legacy rows without losing media, order, or column counts", () => {
    const source: BlockDocument = [
      {
        type: "mediaRow",
        id: "row",
        props: { columns: 2 },
        children: [
          {
            type: "image",
            id: "photo",
            props: { url: "https://example.com/photo.png" },
          },
          {
            type: "linkCard",
            id: "link",
            props: { url: "https://example.com" },
          },
          {
            type: "audio",
            id: "audio",
            props: { url: "https://example.com/audio.mp3" },
          },
        ],
      },
    ];
    const migrated = documentSchema.parse(migrateMediaRows(source));
    expect(migrated.map((block) => block.type)).toEqual([
      "columnList",
      "columnList",
    ]);
    expect(
      migrated.flatMap((row) =>
        row.children?.flatMap((column) =>
          column.children?.map((child) => child.id),
        ),
      ),
    ).toEqual(["photo", "link", "audio", undefined]);
    expect(documentSchema.parse(JSON.parse(JSON.stringify(migrated)))).toEqual(
      migrated,
    );
    expect(source[0].type).toBe("mediaRow");
  });
  test("rejects orphan columns, invalid widths and malformed column lists", () => {
    expect(
      documentSchema.safeParse([
        { type: "column", children: [{ type: "paragraph" }] },
      ]).success,
    ).toBe(false);
    for (const children of [
      [{ type: "column", children: [{ type: "paragraph" }] }],
      [{ type: "paragraph" }, { type: "paragraph" }],
      [
        {
          type: "column",
          props: { width: -1 },
          children: [{ type: "paragraph" }],
        },
        { type: "column", children: [{ type: "paragraph" }] },
      ],
    ])
      expect(
        documentSchema.safeParse([{ type: "columnList", children }]).success,
      ).toBe(false);
  });
});

describe("column layout settings", () => {
  const columns: BlockDocument = [
    {
      type: "column",
      props: { width: 1 },
      children: [{ id: "one", type: "paragraph", content: "One" }],
    },
    {
      type: "column",
      props: { width: 2 },
      children: [
        {
          id: "two",
          type: "image",
          props: { url: "https://example.com/photo.png" },
        },
      ],
    },
    {
      type: "column",
      props: { width: 1 },
      children: [{ id: "three", type: "paragraph", content: "Three" }],
    },
  ];
  test("preserves content and order when reducing columns, without mutating the source", () => {
    const before = JSON.stringify(columns);
    const resized = resizeColumnCount(columns, 2);
    expect(
      resized.flatMap((column) => column.children?.map((child) => child.id)),
    ).toEqual(["one", "two", "three"]);
    expect(resized[1].children).toHaveLength(2);
    expect(JSON.stringify(columns)).toBe(before);
    expect(resizeColumnCount(resized, 4)).toHaveLength(4);
    expect(
      documentSchema.safeParse([{ type: "columnList", children: resized }])
        .success,
    ).toBe(true);
  });
  test("redistributes width while preserving other columns' relative proportions", () => {
    const updated = setColumnPercentage(columns, 0, 40);
    const widths = columnPercentages(updated);
    expect(widths[0]).toBeCloseTo(40);
    expect(widths[1]).toBeCloseTo(40);
    expect(widths[2]).toBeCloseTo(20);
    expect(columnPercentages(columns)).toEqual([25, 50, 25]);
  });
  test("round trips layout settings, defaults old rows, and rejects invalid input", () => {
    const props = {
      gap: 24,
      mediaLayout: "wide",
      mediaHeight: 320,
      mediaFit: "contain",
      equalCards: true,
    };
    const document = [{ type: "columnList", props, children: columns }];
    expect(
      documentSchema.parse(JSON.parse(JSON.stringify(document)))[0].props,
    ).toEqual(props);
    expect(
      documentSchema.parse([
        { type: "columnList", props: {}, children: columns },
      ])[0].props,
    ).toMatchObject({ gap: 8, mediaLayout: "original", equalCards: false });
    for (const patch of [
      { gap: -1 },
      { gap: 65 },
      { gap: 1.5 },
      { mediaHeight: 641 },
      { mediaLayout: "bad" },
      { mediaFit: "fill" },
      { equalCards: "true" },
    ]) {
      expect(
        documentSchema.safeParse([
          { ...document[0], props: { ...props, ...patch } },
        ]).success,
      ).toBe(false);
    }
  });
});

test("post writes derive the first top-level heading, including formatted links, without mutating content", () => {
  const content: BlockDocument = [
    { type: "paragraph", children: [{ type: "heading", content: "Nested" }] },
    {
      type: "heading",
      content: [
        { type: "text", text: "  Hello ", styles: { bold: true } },
        {
          type: "link",
          href: "https://example.com",
          content: [{ type: "text", text: "世界", styles: {} }],
        },
        { type: "text", text: "  ", styles: {} },
      ],
    },
    { type: "heading", content: "Later" },
  ];
  const original = JSON.stringify(content);
  const record = postSaveSchema.parse({
    id: "f74b0061-fb0d-48dd-8ef2-fc76b576d5dc",
    title: "Stale stored title",
    content,
    status: "show",
    published_at: "2026-09-16T00:00:00Z",
  });
  expect(record.title).toBe("Hello 世界");
  expect(JSON.stringify(content)).toBe(original);
  expect(documentTitle([{ type: "heading", content: " " }, ...content])).toBe(
    "",
  );
  expect(documentTitle([{ type: "paragraph", content: "Body only" }])).toBe("");
});

test("posts and thoughts derive the same Unicode summaries from the document", () => {
  const input = {
    status: "show",
    published_at: "2026-09-16T00:00:00Z",
    content: [
      { type: "heading", content: "Title" },
      { type: "paragraph", content: `${"a".repeat(193)}🐦 end` },
    ],
    title: "Other",
    character_count: 0,
    excerpt: "Other",
  };
  const summary = {
    character_count: 202,
    excerpt: `Title\n${"a".repeat(193)}🐦`,
  };
  const result = postSaveSchema.parse(input);
  expect(result).toMatchObject({ ...summary, title: "Title" });
  expect(result).not.toHaveProperty("kind");
  const thought = contentSaveSchema.parse(input);
  expect(thought).toMatchObject(summary);
  expect(thought).not.toHaveProperty("title");
});

test("editing or clearing a hidden thought replaces its previous summary", () => {
  const thought = contentSaveSchema.parse({
    status: "hide",
    published_at: "2026-09-16T00:00:00Z",
    content: [{ type: "paragraph", content: "茶 🐦" }],
  });
  expect(thought).toMatchObject({ character_count: 2, excerpt: "茶 🐦" });
  expect(contentSaveSchema.parse({ ...thought, content: [] })).toMatchObject({
    character_count: 0,
    excerpt: "",
  });
});
