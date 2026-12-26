import type { SnakePalette } from "#components/snake/palette";
import { ansi } from "#terminal/design/index";

export const snakePalette = {
  background: ansi.background,
  text: ansi.text,
  accent: ansi.green,
  border: "#515151",
  hover: "#303030",
  grid: "#383838",
  body: ansi.green,
  shadow: "#609e24",
  head: "#c8ff8a",
  eyes: ansi.background,
  food: ansi.red,
  highlight: ansi.text,
  leaf: ansi.green,
} satisfies SnakePalette;
