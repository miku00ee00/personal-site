import { rejects } from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { ServerBlockNoteEditor } from "@blocknote/server-util";
import * as Effect from "effect/Effect";
import { describe, expect, test, vi } from "vitest";

import { getDocument } from "#modules/browser";
import type { BlockDocument } from "#modules/content/document.schema";
import { activateCodeControl } from "#site/components/blocknote/code-controls.browser";

vi.doMock("server-only", () => ({}));
// Next compiles StyleX. Stub its classes for HTML rendering tests.
vi.doMock("#site/components/blocknote/article.style", () => ({
  articleStyles: Object.fromEntries(
    [
      "block",
      "section",
      "levelThree",
      "adjacentHeadings",
      "afterHeading",
      "listGap",
      "inlineCode",
      "pre",
      "source",
    ].map((name) => [name, { $$css: true, [name]: `article-${name}` }]),
  ),
}));
vi.doMock("#site/components/blocknote/link-card.style", () => ({
  cardStyles: Object.fromEntries(
    ["card", "copy", "title", "description", "source", "image", "logo"].map(
      (name) => [name, {}],
    ),
  ),
}));
vi.doMock("#site/components/blocknote/code-block.style", () => ({
  codeStyles: Object.fromEntries(
    [
      "root",
      "article",
      "toolbar",
      "articleToolbar",
      "language",
      "button",
      "articleButton",
      "diagram",
      "image",
      "notice",
    ].map((name) => [name, {}]),
  ),
}));
const renderer = await import("./document-render.service");
const renderDocument = (document: BlockDocument) =>
  Effect.runPromise(renderer.renderDocument(document));
const renderArticleDocument = (document: BlockDocument) =>
  Effect.runPromise(renderer.renderArticleDocument(document));

test("loads the document renderer with Lambda's native Node module restrictions", async () => {
  const program = `
    import { ServerBlockNoteEditor } from "@blocknote/server-util";
    const editor = ServerBlockNoteEditor.create();
    await editor._withJSDOM(async () => {
      window.localStorage.setItem("renderer-smoke", "ready");
      if (window.localStorage.getItem("renderer-smoke") !== "ready") {
        throw new Error("Renderer DOM storage is unavailable");
      }
    });
    console.log(await editor.blocksToFullHTML([
      { type: "paragraph", content: "Native Node rendering" },
      {
        type: "heading",
        props: { level: 2, isToggleable: true },
        content: "Toggle heading",
        children: [{ type: "paragraph", content: "Heading child" }]
      },
      {
        type: "toggleListItem",
        content: "Toggle list",
        children: [{ type: "paragraph", content: "List child" }]
      }
    ]));
  `;
  const { stdout: html } = await promisify(execFile)("node", [
    "--no-experimental-require-module",
    "--input-type=module",
    "-e",
    program,
  ]);
  expect(html).toContain("Native Node rendering");
  expect(html).toContain("Toggle heading");
  expect(html).toContain("Heading child");
  expect(html).toContain("Toggle list");
  expect(html).toContain("List child");
  expect(html).toContain('data-is-toggleable="true"');
  expect(html).toContain('data-content-type="toggleListItem"');
});

describe("dashboard static documents", () => {
  test("renders formatted and nested content without an editable surface", async () => {
    const html = await renderDocument([
      { type: "heading", props: { level: 2 }, content: "A heading" },
      {
        type: "paragraph",
        content: [{ type: "text", text: "Strong", styles: { bold: true } }],
        children: [{ type: "bulletListItem", content: "Nested" }],
      },
      {
        type: "image",
        props: { url: "https://example.com/photo.webp", caption: "A photo" },
      },
    ]);
    expect(html).toContain("<h2");
    expect(html).toContain("<strong>Strong</strong>");
    expect(html).toContain("Nested");
    expect(html).toContain("https://example.com/photo.webp");
    expect(html).toContain('data-viewer-trigger=""');
    expect(html).toContain('data-src="https://example.com/photo.webp"');
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Preview');
    expect(html).not.toContain('contenteditable="true"');
  });
  test("escapes text and rejects executable links", async () => {
    const html = await renderDocument([
      { type: "paragraph", content: '<script>alert("x")</script>' },
    ]);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    await rejects(
      renderDocument([
        {
          type: "paragraph",
          content: [{ type: "link", href: "javascript:alert(1)", content: [] }],
        },
      ]),
    );
  });
  test("reserves the intrinsic image ratio independently of the preview width", async () => {
    const html = await renderDocument([
      {
        type: "image",
        props: {
          url: "https://example.com/portrait.webp",
          previewWidth: 240,
          intrinsicWidth: 800,
          intrinsicHeight: 1200,
        },
      },
      {
        type: "image",
        props: {
          url: "https://example.com/small.webp",
          intrinsicWidth: 128,
          intrinsicHeight: 96,
        },
      },
      { type: "image", props: { url: "https://example.com/unknown.webp" } },
    ]);
    await ServerBlockNoteEditor.create()._withJSDOM(async () => {
      const container = getDocument().createElement("div");
      container.innerHTML = html;
      const [portrait, small, unknown] = container.querySelectorAll(
        "[data-viewer-trigger] img",
      );
      expect(portrait.getAttribute("loading")).toBe("lazy");
      expect(portrait.getAttribute("width")).toBe("800");
      expect(portrait.getAttribute("height")).toBe("1200");
      expect(
        portrait.closest<HTMLElement>(".bn-file-block-content-wrapper")?.style
          .width,
      ).toBe("240px");
      expect(
        small.closest<HTMLElement>(".bn-file-block-content-wrapper")?.style
          .width,
      ).toBe("128px");
      expect(unknown.hasAttribute("height")).toBe(false);
      expect(unknown.getAttribute("style")).toContain(
        "--cms-image-ratio: 4 / 3",
      );
      expect(portrait.getAttribute("style")).toContain(
        "--cms-image-ratio: 800 / 1200",
      );
    });
  });
  test("escapes image preview attributes without changing the source document", async () => {
    const source = [
      {
        type: "image" as const,
        props: {
          url: "https://example.com/photo.webp?a=1&b=2",
          name: 'Photo " onclick="alert(1)',
          caption: "A <photo>",
        },
      },
    ];
    const html = await renderDocument(source);
    expect(html).toContain(
      'data-src="https://example.com/photo.webp?a=1&amp;b=2"',
    );
    expect(html).not.toContain(' onclick="');
    expect(html).toContain("A &lt;photo&gt;");
    expect(source[0].props.name).toBe('Photo " onclick="alert(1)');
  });
  test("keeps concurrent documents separate and restores DOM globals", async () => {
    expect(getDocument).toThrow();
    const html = await Promise.all(
      ["First", "Second"].map((content) =>
        renderDocument([{ type: "paragraph", content }]),
      ),
    );
    expect(html[0]).toContain("First");
    expect(html[0]).not.toContain("Second");
    expect(html[1]).toContain("Second");
    expect(getDocument).toThrow();
  });
});

describe("public article documents", () => {
  test("adds article classes without replacing BlockNote markup or styling the dashboard", async () => {
    const blocks = [
      { type: "heading" as const, content: "Title" },
      {
        type: "heading" as const,
        props: { level: 2 as const },
        content: "Section",
      },
      {
        type: "heading" as const,
        props: { level: 3 as const },
        content: "Topic",
      },
      {
        type: "paragraph" as const,
        content: [
          { type: "text" as const, text: "inline", styles: { code: true } },
        ],
      },
      { type: "bulletListItem" as const, content: "First" },
      { type: "bulletListItem" as const, content: "Second" },
    ];
    const { html } = await renderArticleDocument(blocks);
    expect(await renderDocument(blocks)).not.toContain("article-block");
    await ServerBlockNoteEditor.create()._withJSDOM(async () => {
      const root = getDocument().createElement("div");
      root.innerHTML = html;
      expect(
        root.querySelector("h2.bn-inline-content.article-section")?.textContent,
      ).toBe("Section");
      expect(
        root.querySelector(
          ".bn-block-outer.article-adjacentHeadings .article-levelThree h3",
        )?.textContent,
      ).toBe("Topic");
      expect(
        root.querySelector(".article-afterHeading code.article-inlineCode")
          ?.textContent,
      ).toBe("inline");
      expect(root.querySelector(".article-listGap")?.textContent).toBe(
        "Second",
      );
    });
  });

  test("labels article snippets by language and preserves the exact source when wrapping", async () => {
    const source = "  const answer = 42;\n";
    const blocks = [
      {
        type: "codeBlock" as const,
        props: { language: "ts" },
        content: source,
      },
      {
        type: "codeBlock" as const,
        props: { language: "text" },
        content: "<raw>",
      },
    ];
    const { html } = await renderArticleDocument(blocks);
    expect(await renderDocument(blocks)).not.toContain(
      'data-code-action="wrap"',
    );
    await ServerBlockNoteEditor.create()._withJSDOM(async () => {
      const root = getDocument().createElement("div");
      root.innerHTML = html;
      const [typescript, plain] = root.querySelectorAll("[data-code-surface]");
      expect(
        typescript.querySelector("pre.shiki.article-pre code.article-source")
          ?.textContent,
      ).toBe(source);
      expect(typescript.querySelector("span")?.textContent).toBe("TypeScript");
      expect(plain.querySelector("span")?.textContent).toBe("");
      const wrap = typescript.querySelector('[data-code-action="wrap"]');
      expect(wrap?.getAttribute("aria-pressed")).toBe("false");
      expect(wrap?.hasAttribute("hidden")).toBe(true);
      const view = root.ownerDocument.defaultView;
      if (!view) throw new Error("Missing document window");
      vi.stubGlobal("Element", view.Element);
      try {
        await activateCodeControl(wrap);
        expect(wrap?.getAttribute("aria-pressed")).toBe("true");
        expect(typescript.querySelector("[data-wrap] code")?.textContent).toBe(
          source,
        );
        await activateCodeControl(wrap);
        expect(typescript.querySelector("[data-wrap]")).toBeNull();
        expect(typescript.querySelector("code")?.textContent).toBe(source);
      } finally {
        vi.unstubAllGlobals();
      }
      expect(plain.querySelector("code")?.textContent).toBe("<raw>");
    });
  });

  test("renders the title once and preserves nested headings with stable, unique anchors", async () => {
    const document = [
      {
        type: "heading" as const,
        content: "Article title",
        children: [{ type: "paragraph" as const, content: "Title child" }],
      },
      {
        id: "duplicate",
        type: "heading" as const,
        content: "Repeated",
        children: [
          {
            type: "heading" as const,
            props: { level: 3 as const },
            content: "Nested",
          },
        ],
      },
      { id: "duplicate", type: "heading" as const, content: "Repeated" },
      {
        type: "paragraph" as const,
        content: '<h2 id="bad">Not a heading</h2>',
      },
    ];
    const first = await renderArticleDocument(document);
    const second = await renderArticleDocument(document);
    expect(first.headings).toEqual(second.headings);
    expect(new Set(first.headings.map(({ id }) => id)).size).toBe(3);
    expect(first.html).not.toContain("Article title");
    expect(first.html).toContain("Title child");
    expect(first.html).not.toContain('<h2 id="bad">');
    for (const heading of first.headings)
      expect(first.html).toContain(`id="${heading.id}"`);
    expect(document[0].content).toBe("Article title");
  });
  test("content changes produce new rendered results and heading-free articles omit the TOC", async () => {
    const first = await renderArticleDocument([
      { type: "heading", content: "Title" },
      { type: "paragraph", content: "Original" },
    ]);
    const next = await renderArticleDocument([
      { type: "heading", content: "Title" },
      { type: "paragraph", content: "Updated" },
    ]);
    expect(first.headings).toEqual([]);
    expect(next.html).toContain("Updated");
    expect(next.html).not.toContain("Original");
  });
});

describe("custom content HTML", () => {
  test("exports safe card links and image preview buttons", async () => {
    const html = await renderDocument([
      { type: "image", props: { url: "https://example.com/image.png" } },
      {
        type: "linkCard",
        props: {
          url: "https://example.com",
          title: "<script>Card</script>",
          description: "Description",
          image: "https://example.com/cover.png",
          icon: "https://example.com/logo.png",
        },
      },
    ]);
    expect(html).toContain('data-content-type="linkCard"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("&lt;script&gt;Card&lt;/script&gt;");
    expect(html).toContain('width="16" height="16"');
    expect(html).toContain('width="144" height="128"');
    expect(html.match(/loading="lazy"/g)).toHaveLength(3);
    expect(html).toContain('data-viewer-trigger=""');
    expect(html).not.toContain('data-src="https://example.com/cover.png"');
    expect(html).toContain("Description");
  });
});

test("exports official columns with widths, media controls and saved cards", async () => {
  const html = await renderDocument([
    {
      type: "columnList",
      children: [
        {
          type: "column",
          props: { width: 0.8 },
          children: [
            {
              type: "linkCard",
              props: { url: "https://example.com", title: "Saved preview" },
            },
          ],
        },
        {
          type: "column",
          props: { width: 1.2 },
          children: [
            { type: "image", props: { url: "https://example.com/photo.png" } },
          ],
        },
      ],
    },
  ]);
  expect(html).toContain('data-node-type="columnList"');
  expect(html).toContain('data-width="0.8"');
  expect(html).toContain("Saved preview");
  expect(html).toContain('data-viewer-trigger=""');
});

test("exports saved layout controls and image dimensions without editor controls", async () => {
  const html = await renderDocument([
    {
      type: "columnList",
      props: {
        gap: 24,
        mediaLayout: "equalHeight",
        mediaHeight: 320,
        mediaFit: "contain",
        equalCards: true,
      },
      children: [
        {
          type: "column",
          props: { width: 1 },
          children: [
            {
              type: "image",
              props: { url: "https://example.com/a.png", previewWidth: 96 },
            },
          ],
        },
        {
          type: "column",
          props: { width: 2 },
          children: [
            {
              type: "linkCard",
              props: {
                url: "https://example.com",
                image: "https://example.com/b.png",
                title: "A card",
              },
            },
          ],
        },
      ],
    },
  ]);
  expect(html).toContain('data-gap="24"');
  expect(html).toContain('data-medialayout="equalHeight"');
  expect(html).toContain('data-mediafit="contain"');
  expect(html).toContain('data-equalcards="true"');
  expect(html).toContain("--cms-media-height: 320px");
  expect(html).toContain("--cms-column-gap: 24px");
  expect(html).toContain("minmax(0, 1fr) minmax(0, 2fr)");
  expect(html).toContain("data-cms-link-card");
  expect(html).toContain("data-cms-card-image");
  expect(html).not.toContain("Column layout");
});

test("published code keeps highlighting outside the editor's web preset", async () => {
  const source = "fn main() {}";
  const html = await renderDocument([
    { type: "codeBlock", props: { language: "rust" }, content: source },
  ]);
  expect(html).toContain("--shiki-token-keyword");
});

test("highlights code, preserves copy text and exports switchable PlantUML", async () => {
  const source = 'const greeting = "<hello>";\n  console.log(greeting);\n';
  const uml = "@startuml\nAlice -> Bob: Hello\n@enduml";
  const html = await renderDocument([
    { type: "codeBlock", props: { language: "typescript" }, content: source },
    { type: "codeBlock", props: { language: "puml" }, content: uml },
    {
      type: "codeBlock",
      props: { language: "unknown-language" },
      content: "<unsafe> & plain",
    },
  ]);
  expect(html).toContain("--shiki-token-keyword");
  expect(html).toContain('data-code-action="copy"');
  expect(html).toContain('data-code-action="toggle"');
  expect(html).toContain("https://www.plantuml.com/plantuml/svg/");
  await ServerBlockNoteEditor.create()._withJSDOM(async () => {
    const container = getDocument().createElement("div");
    container.innerHTML = html;
    const blocks = container.querySelectorAll("[data-code-surface]");
    expect(blocks).toHaveLength(3);
    expect(blocks[0].querySelector("code")?.textContent).toBe(source);
    expect(blocks[1].querySelector("code")?.textContent).toBe(uml);
    expect(
      blocks[1].querySelector("[data-code-source]")?.hasAttribute("hidden"),
    ).toBe(true);
    expect(blocks[2].querySelector("code")?.textContent).toBe(
      "<unsafe> & plain",
    );
  });
});
