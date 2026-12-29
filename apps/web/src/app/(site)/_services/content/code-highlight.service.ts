import "server-only";
import {
  bundledLanguages,
  bundledLanguagesInfo,
  createHighlighter,
  createCssVariablesTheme,
} from "shiki";

import { isPlantUml } from "#site/components/blocknote/plantuml.helper";

const grammars = new Map(Object.entries(bundledLanguages));
const languageNames = new Map(
  bundledLanguagesInfo.flatMap(({ id, name, aliases = [] }) =>
    [id, ...aliases].map((key) => [key, name] as const),
  ),
);

export const codeLanguageName = (language: string) => {
  const id = language.toLowerCase();
  if (["text", "plaintext", "txt"].includes(id)) return "";
  if (isPlantUml(id)) return "PlantUML";
  return languageNames.get(id) ?? language;
};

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
