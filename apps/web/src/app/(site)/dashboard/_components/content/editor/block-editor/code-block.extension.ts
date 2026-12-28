import { createBlockSpec, defaultBlockSpecs } from "@blocknote/core";

import { getDocument } from "#modules/browser";
import { createCodeSurface } from "#site/components/blocknote/code-block.helper";
import {
  activateCodeControl,
  showDiagramError,
} from "#site/components/blocknote/code-controls.browser";
import { plantUmlUrl } from "#site/components/blocknote/plantuml.helper";

import { codeHighlightLanguage } from "./code-highlight.browser";
import { createCodeLanguageInput } from "./code-language.browser";

const codeText = (
  content: string | readonly Readonly<{ text: string }>[] | undefined,
) =>
  typeof content === "string"
    ? content
    : (content?.map((part) => part.text).join("") ?? "");
const base = defaultBlockSpecs.codeBlock;
// Node views can be recreated by editor transactions; view state is not document data.
const sourceViews = new WeakMap<object, Set<string>>();
export const codeBlock = createBlockSpec(
  base.config,
  {
    ...base.implementation,
    meta: {
      ...base.implementation.meta,
      highlight: (block) => codeHighlightLanguage(block.props.language),
    },
    render: (block, editor) => {
      const page = getDocument();
      const pre = page.createElement("pre");
      const code = page.createElement("code");
      pre.append(code);
      const source = codeText(block.content);
      let visibleSources = sourceViews.get(editor);
      if (!visibleSources) {
        visibleSources = new Set();
        sourceViews.set(editor, visibleSources);
      }
      if (!source) visibleSources.add(block.id);
      const surface = createCodeSurface(
        pre,
        block.props.language,
        source,
        visibleSources.has(block.id),
      );
      const languageInput = editor.isEditable
        ? createCodeLanguageInput(page, block.props.language, (language) =>
            editor.updateBlock(block.id, { props: { language } }),
          )
        : null;
      if (languageInput) surface.label.replaceWith(languageInput.input);
      const click = (event: MouseEvent) => {
        if (
          event.target instanceof Element &&
          event.target.closest('[data-code-action="toggle"]')
        ) {
          if (surface.sourceView.hidden) visibleSources.add(block.id);
          else visibleSources.delete(block.id);
        }
        void activateCodeControl(event.target, plantUmlUrl);
      };
      surface.root.addEventListener("click", click);
      const error = (event: Event) => showDiagramError(event.target);
      surface.root.addEventListener("error", error, true);
      return {
        dom: surface.root,
        contentDOM: code,
        // Toolbar state is UI only; reparsing it would replace the focused input.
        ignoreMutation: (mutation) =>
          mutation.type !== "selection" && !code.contains(mutation.target),
        destroy: () => {
          languageInput?.destroy();
          surface.root.removeEventListener("click", click);
          surface.root.removeEventListener("error", error, true);
        },
      };
    },
  },
  base.extensions,
)();
