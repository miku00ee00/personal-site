import * as stylex from "@stylexjs/stylex";

import { color } from "#site/design/tokens/color.stylex";

// Muted captions sit directly over the lamp glow and tinted backgrounds.
export const publicInk = stylex.createTheme(color, {
  muted: "light-dark(#52525b, #a1a1aa)",
});

export const deskMaterial = stylex.defineVars({
  book: "light-dark(#6e775b, #536044)",
  bookSpine: "light-dark(#884b39, #663b32)",
  bookBack: "light-dark(#ad624b, #86503e)",
  bookInk: "light-dark(#f3e6c8, #eee0c5)",
  paperEdge: "light-dark(#e1dacb, #aaa18d)",
  ruledPaper:
    "repeating-linear-gradient(transparent 0 27px, light-dark(#887c6b12, #403b3026) 27px 28px)",
  cloth:
    "repeating-linear-gradient(90deg, #ffffff06 0 1px, transparent 1px 3px)",
  metal: "light-dark(#a6a49b, #85877e)",
  highlight: "light-dark(#ffffff18, #ffffff20)",
});

export const displayMaterial = stylex.defineVars({
  casing: "light-dark(#dfd6bc, #797767)",
  casingShade: "light-dark(#b8b096, #4b4e43)",
  screen: "#141414",
});

export const recordMaterial = stylex.defineVars({
  text: "light-dark(#eee7da, #f2ecdf)",
  accent: "light-dark(#e8aa8b, #f2b393)",
  rail: "light-dark(#777b70, #92978b)",
  hover: "#46483f",
  vinyl: "light-dark(#20221f, #171a18)",
  grooves: "light-dark(#363832, #393f38)",
  sheen:
    "conic-gradient(from 25deg, transparent 0deg, light-dark(#ffffff12, #ffffff18) 45deg, transparent 95deg, #00000066 180deg, light-dark(#ffffff14, #ffffff20) 250deg, transparent 300deg)",
  mark: "#d28a6e",
  label: "light-dark(#ad624b, #94543f)",
  tonearm:
    "linear-gradient(90deg, light-dark(#77756e, #575950), light-dark(#d5d1c5, #a5a999) 45%, light-dark(#858078, #666b5e))",
  pivot:
    "radial-gradient(circle at 40% 30%, light-dark(#d6d4c9, #a6aa9d), light-dark(#8a8983, #62685c))",
});

export const objectShadow = stylex.defineVars({
  contact:
    "2px 5px 8px light-dark(#40321d20, #0003), 0 1px 2px light-dark(#40321d18, #0002)",
  lifted:
    "8px 18px 28px light-dark(#40321d24, #0004), 2px 4px 8px light-dark(#40321d14, #0002)",
  detail: "2px 3px 3px #0002",
});
