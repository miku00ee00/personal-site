import * as stylex from "@stylexjs/stylex";

export const lampIntensity = stylex.defineVars({
  glowOpacity: "1",
  bulbOpacity: "1",
});

export const lampOff = stylex.createTheme(lampIntensity, {
  glowOpacity: "0",
  bulbOpacity: "0.25",
});
