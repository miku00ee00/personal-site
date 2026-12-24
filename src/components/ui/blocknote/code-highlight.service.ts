import {
  bundledLanguages,
  createHighlighter,
  createCssVariablesTheme,
} from "shiki/bundle/web";
import * as z from "zod";

declare const SHIKI_LANGUAGE_OPTIONS: string;
const languageOptions = z.array(
  z.object({ id: z.string(), name: z.string(), aliases: z.array(z.string()) }),
);
export const codeLanguages = [
  { id: "text", name: "Plain text", aliases: ["txt", "plaintext"] },
  { id: "plantuml", name: "PlantUML", aliases: ["puml"] },
  ...languageOptions.parse(JSON.parse(SHIKI_LANGUAGE_OPTIONS)),
];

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
