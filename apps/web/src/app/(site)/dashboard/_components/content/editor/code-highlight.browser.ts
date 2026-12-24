import {
  bundledLanguages,
  createHighlighter,
  createCssVariablesTheme,
} from "shiki/bundle/web";

let highlighter: ReturnType<typeof createHighlighter> | undefined;
export function codeHighlightLanguage(language: string) {
  const normalized = language.toLowerCase();
  return Object.hasOwn(bundledLanguages, normalized) ? normalized : "text";
}
export function getCodeHighlighter() {
  highlighter ??= createHighlighter({
    themes: [createCssVariablesTheme({ name: "site" })],
    langs: [],
  });
  return highlighter;
}
