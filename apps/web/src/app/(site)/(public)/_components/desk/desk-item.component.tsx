import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";

import type { DeskItem } from "#lib/shared/desk/desk-configuration.schema";
import { media } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";

import { deskMedia } from "../../_design/layout.stylex";

const styles = stylex.create({
  root: {
    display: { default: "none", [deskMedia.wide]: "block" },
    position: "absolute",
    minWidth: 0,
    maxWidth: "100%",
    zIndex: { default: 1, ":hover": 2, ":focus-within": 2 },
  },
  intro: {
    left: "50%",
    top: { default: "49%", [deskMedia.wideShort]: "54%" },
    width: "min(390px, 32cqw)",
    maxWidth: "560px",
    transform: "translate(-50%, -50%)",
  },
  lamp: {
    display: "block",
    width: "120px",
    height: "120px",
    left: "50%",
    top: { default: 0, [deskMedia.wideShort]: "-56px" },
    transform: "translateX(-50%)",
  },
  books: {
    width: "214px",
    left: "13%",
    top: { default: "7%", [deskMedia.wideShort]: "1%" },
    transform: "rotate(-9deg)",
  },
  display: {
    display: { default: "contents", [deskMedia.wide]: "block" },
    left: "5%",
    bottom: { default: "12%", [deskMedia.wideShort]: "5%" },
    width: "clamp(360px, 27cqw, 390px)",
    maxWidth: "420px",
    transform: {
      default: "rotate(-7deg)",
      ":hover": "translateY(-4px) rotate(0deg)",
      ":has(dialog:modal)": "translateY(-4px) rotate(0deg)",
      ":has(:focus-visible)": "translateY(-4px) rotate(0deg)",
    },
    transitionProperty: "transform",
    transitionDuration: { default: motionToken.slow, [media.reduce]: "0s" },
  },
  record: {
    right: { default: "8%", [deskMedia.wideShort]: "5%" },
    top: { default: "8%", [deskMedia.wideShort]: "2%" },
    width: "clamp(250px, 34dvh, 290px)",
    maxWidth: "320px",
    transform: "rotate(8deg)",
  },
  letter: {
    right: { default: "9%", [deskMedia.wideShort]: "5%" },
    bottom: { default: "20%", [deskMedia.wideShort]: "5%" },
    width: "225px",
    maxWidth: "calc(100% - 24px)",
    transform: "rotate(7deg)",
  },
  coffee: {
    width: "145px",
    height: "130px",
    zIndex: 0,
    pointerEvents: "auto",
    left: { default: "63%", [deskMedia.wideShort]: "67%" },
    bottom: { default: "5%", [deskMedia.wideShort]: "8%" },
    transform: "rotate(-23deg)",
  },
  pencil: {
    width: "118px",
    height: "35px",
    left: { default: "35%", [deskMedia.wideShort]: "33%" },
    top: "22%",
    transform: "rotate(-21deg)",
    pointerEvents: "none",
  },
});

export function DeskItemFrame({
  item,
  children,
}: Readonly<{ item: DeskItem; children: ReactNode }>) {
  const decorative = item.type === "coffee" || item.type === "pencil";
  return (
    <div
      data-desk-item={item.type}
      aria-hidden={decorative || undefined}
      {...stylex.props(styles.root, styles[item.type])}
    >
      {children}
    </div>
  );
}
