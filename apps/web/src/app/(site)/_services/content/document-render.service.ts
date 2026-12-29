import "server-only";
import { ServerBlockNoteEditor } from "@blocknote/server-util";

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
let rendering: Promise<void> = Promise.resolve();

export const renderDocument = async (document: BlockDocument) =>
  renderBlocks(documentSchema.parse(document));

const renderBlocks = async (
  blocks: BlockDocument,
  article = false,
): Promise<string> => {
  // The exporter temporarily changes JSDOM globals; serialize exports across requests.
  const result = rendering.then(async () => {
    renderer ??= createRenderer();
    const html = await renderer.blocksToFullHTML(blocks);
    // Use the exporter's DOM context so media attributes are escaped by the serializer.
    return renderer._withJSDOM(async () => {
      const page = getDocument();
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
        highlighted.innerHTML = await highlightCode(source, language);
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
  });
  rendering = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
};

/** Attach anchors only to exporter-generated heading tags, never to source text. */
export const renderArticleDocument = async (document: BlockDocument) => {
  const { blocks, headings } = prepareArticle(documentSchema.parse(document));
  const html = await renderBlocks(blocks, true);
  let index = 0;
  return {
    html: html.replace(/<h([1-6])\b/g, (tag) => {
      const heading = headings.at(index++);
      return heading ? `${tag} id="${heading.id}"` : tag;
    }),
    headings: headings.filter((heading) => heading.text.length > 0),
  };
};
