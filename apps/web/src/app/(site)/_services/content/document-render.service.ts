import "server-only";
import { ServerBlockNoteEditor } from "@blocknote/server-util";
import * as Effect from "effect/Effect";
import * as Semaphore from "effect/Semaphore";

import { getDocument } from "#modules/browser";
import {
  type BlockDocument,
  documentSchema,
} from "#modules/content/document.schema";
import { styleArticle } from "#site/components/blocknote/article.helper";
import { cmsSchema } from "#site/components/blocknote/blocknote.schema";
import { createCodeSurface } from "#site/components/blocknote/code-block.helper";
import { prepareArticle } from "#site/helpers/article.helper";

import { codeLanguageName, highlightCode } from "./code-highlight.service";

let renderer: ReturnType<typeof createRenderer> | undefined;
const createRenderer = () =>
  ServerBlockNoteEditor.create({ schema: cmsSchema });
const rendering = Semaphore.makeUnsafe(1);

const formatHtml = Effect.fn(function* (
  page: Document,
  html: string,
  article: boolean,
) {
  const container = page.createElement("div");
  container.innerHTML = html;
  for (const pre of container.querySelectorAll("pre")) {
    const code = pre.querySelector("code");
    if (!code) continue;
    const source = code.textContent;
    const language =
      pre
        .closest('[data-content-type="codeBlock"]')
        ?.getAttribute("data-language") ??
      code.className.match(/language-([^ ]+)/)?.[1] ??
      "text";
    const highlighted = page.createElement("div");
    highlighted.innerHTML = yield* highlightCode(source, language);
    const next = highlighted.querySelector("pre");
    if (next)
      (pre.closest("[data-code-surface]") ?? pre).replaceWith(
        createCodeSurface(next, language, source, {
          articleLanguage: article ? codeLanguageName(language) : undefined,
        }).root,
      );
  }
  for (const image of container.querySelectorAll("img[src]")) {
    if (image.closest("a, button")) continue;
    const src = image.getAttribute("src");
    if (!src) continue;
    const alt =
      image.getAttribute("alt") ||
      image
        .closest('[data-content-type="image"]')
        ?.querySelector(".bn-file-caption")?.textContent ||
      "";
    const trigger = page.createElement("button");
    trigger.type = "button";
    trigger.setAttribute("data-viewer-trigger", "");
    trigger.setAttribute("data-src", src);
    trigger.setAttribute("data-alt", alt);
    trigger.setAttribute(
      "aria-label",
      alt ? `Preview ${alt}` : "Preview image",
    );
    image.setAttribute("loading", "lazy");
    image.setAttribute("decoding", "async");
    image.replaceWith(trigger);
    trigger.append(image);
  }
  if (article) styleArticle(container);
  return container.innerHTML;
});

// The exporter temporarily changes JSDOM globals; serialize exports across requests.
const renderBlocks = Effect.fn(
  function* (blocks: BlockDocument, article: boolean) {
    const editor = (renderer ??= createRenderer());
    const html = yield* Effect.tryPromise(() =>
      editor.blocksToFullHTML(blocks),
    );
    // Capture the document so highlighting doesn't need the exporter's globals.
    const page = yield* Effect.tryPromise(() =>
      editor._withJSDOM(() => Promise.resolve(getDocument())),
    );
    return yield* formatHtml(page, html, article);
  },
  Effect.uninterruptible,
  Semaphore.withPermit(rendering),
);

export const renderDocument = Effect.fn(function* (document: BlockDocument) {
  const blocks = yield* Effect.try(() => documentSchema.parse(document));
  return yield* renderBlocks(blocks, false);
});

/** Attach anchors only to exporter-generated heading tags, never to source text. */
export const renderArticleDocument = Effect.fn(function* (
  document: BlockDocument,
) {
  const parsed = yield* Effect.try(() => documentSchema.parse(document));
  const { blocks, headings } = prepareArticle(parsed);
  const html = yield* renderBlocks(blocks, true);
  let index = 0;
  return {
    html: html.replace(/<h([1-6])\b/g, (tag) => {
      const heading = headings.at(index++);
      return heading ? `${tag} id="${heading.id}"` : tag;
    }),
    headings: headings.filter((heading) => heading.text.length > 0),
  };
});
