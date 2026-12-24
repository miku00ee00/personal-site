import { defineConsts, defineVars } from "@stylexjs/stylex";

export const space = defineVars({
  xxs: "4px",
  xs: "8px",
  sm: "12px",
  md: "16px",
  lg: "24px",
  xl: "32px",
  xxl: "48px",
});

export const shape = defineVars({
  fine: "1px",
  rule: "2px",
  small: "4px",
  control: "8px",
  panel: "18px",
  pill: "999px",
  round: "50%",
  touch: "44px",
  header: "76px",
});

export const layer = defineVars({
  navigation: "40",
  modal: "100",
  toast: "300",
});

export const phoneQuery = "(max-width: 600px)";

export const media = defineConsts({
  touch: "@media (hover: none)",
  hover: "@media (hover: hover) and (pointer: fine)",
  phone: `@media ${phoneQuery}`,
  tablet: "@media (max-width: 767px)",
  reduce: "@media (prefers-reduced-motion: reduce)",
  motion: "@media (prefers-reduced-motion: no-preference)",
});
