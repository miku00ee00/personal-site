import { defineConsts } from "@stylexjs/stylex";

export const ansi = defineConsts({
  background: "#141414",
  text: "#e6e6e6",
  dim: "#a6a6a6",
  blue: "#729fff",
  green: "#8ae234",
  yellow: "#fce94f",
  cyan: "#46d7da",
  red: "#ff7272",
});

export const terminalMedia = defineConsts({
  narrow: "@container terminal (width < 660px)",
  short: "@container terminal (height < 420px)",
  tiny: "@container terminal (width < 360px)",
  low: "@container terminal (height < 210px)",
  touch: "@media (pointer: coarse)",
  reduce: "@media (prefers-reduced-motion: reduce)",
});
