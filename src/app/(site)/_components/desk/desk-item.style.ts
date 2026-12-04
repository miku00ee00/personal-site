import * as stylex from "@stylexjs/stylex";

import { media, motionToken } from "#design/tokens.stylex";

export const itemStyles = stylex.create({
  root: {
    display: { default: "none", [media.deskWide]: "block" },
    position: "absolute",
    minWidth: 0,
    maxWidth: "100%",
    zIndex: { default: 1, ":hover": 2, ":focus-within": 2 },
  },
  intro: {
    left: "50%",
    top: { default: "49%", [media.deskShort]: "54%" },
    width: "min(390px, 32cqw)",
    maxWidth: "560px",
    transform: "translate(-50%, -50%)",
  },
  lamp: {
    display: "block",
    width: "120px",
    height: "120px",
    left: "50%",
    top: { default: 0, [media.deskShort]: "-56px" },
    transform: "translateX(-50%)",
  },
  books: {
    width: "214px",
    left: "13%",
    top: { default: "7%", [media.deskShort]: "1%" },
    transform: "rotate(-9deg)",
  },
  display: {
    containerType: "inline-size",
    containerName: "desk-display",
    left: "5%",
    bottom: { default: "12%", [media.deskShort]: "5%" },
    width: "clamp(360px, 27cqw, 390px)",
    maxWidth: "420px",
    transform: {
      default: "rotate(-7deg)",
      ":hover": "translateY(-4px) rotate(0deg)",
      ":has(:focus-visible)": "translateY(-4px) rotate(0deg)",
    },
    transitionProperty: "transform",
    transitionDuration: { default: motionToken.slow, [media.reduce]: "0s" },
  },
  record: {
    right: { default: "8%", [media.deskShort]: "5%" },
    top: { default: "8%", [media.deskShort]: "2%" },
    width: "clamp(250px, 34dvh, 290px)",
    maxWidth: "320px",
    transform: "rotate(8deg)",
  },
  letter: {
    right: { default: "9%", [media.deskShort]: "5%" },
    bottom: { default: "20%", [media.deskShort]: "5%" },
    width: "225px",
    maxWidth: "calc(100% - 24px)",
    transform: "rotate(7deg)",
  },
  coffee: {
    width: "145px",
    height: "130px",
    zIndex: 0,
    pointerEvents: "auto",
    left: { default: "63%", [media.deskShort]: "67%" },
    bottom: { default: "5%", [media.deskShort]: "8%" },
    transform: "rotate(-23deg)",
  },
  pencil: {
    width: "118px",
    height: "35px",
    left: { default: "35%", [media.deskShort]: "33%" },
    top: "22%",
    transform: "rotate(-21deg)",
    pointerEvents: "none",
  },
});
