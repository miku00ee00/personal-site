import { defineConsts } from "@stylexjs/stylex";

export const motionToken = defineConsts({
  fast: "160ms",
  normal: "280ms",
  slow: "650ms",
  wave: "3s",
  ease: "cubic-bezier(0.22, 1, 0.36, 1)",
});
