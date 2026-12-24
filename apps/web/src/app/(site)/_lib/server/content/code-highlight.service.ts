import "server-only";
import {
  bundledLanguages,
  createHighlighter,
  createCssVariablesTheme,
} from "shiki";

const grammars = new Map(Object.entries(bundledLanguages));
let highlighter: ReturnType<typeof createHighlighter> | undefined;

// Published articles retain every language, including those outside the editor preset.
export const highlightCode = async (source: string, language: string) => {
  highlighter ??= createHighlighter({
    themes: [createCssVariablesTheme({ name: "site" })],
    langs: [],
  });
  const instance = await highlighter;
  const id = language.toLowerCase();
  const grammar = grammars.get(id);
  if (grammar) await instance.loadLanguage(grammar);
  return instance.codeToHtml(source, {
    lang: grammar ? id : "text",
    theme: "site",
  });
};
