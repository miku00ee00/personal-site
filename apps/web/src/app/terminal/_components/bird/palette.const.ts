import type { BirdPalette } from "#components/bird/palette.const";
import { ansi } from "#terminal/design/index";

export const birdPalette = {
  background: ansi.background,
  text: ansi.text,
  accent: ansi.green,
  border: "#515151",
  hover: "#303030",
  grid: "#383838",
} satisfies BirdPalette;
