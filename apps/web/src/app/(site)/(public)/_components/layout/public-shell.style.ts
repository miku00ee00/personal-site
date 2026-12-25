import * as stylex from "@stylexjs/stylex";

import { color } from "#site/design/tokens/color.stylex";
import { media, shape, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { deskMedia, siteLayout } from "../../_design/layout.stylex";
import { objectMarker } from "../../_design/object-feedback.stylex";
const texture = `radial-gradient(${color.texture} 0.6px, transparent 0.6px)`;

export const shell = stylex.create({
  root: {
    minWidth: siteLayout.minWidth,
    "::selection": { backgroundColor: color.selection, color: color.text },
    minHeight: "100svh",
    overflowX: "clip",
    display: "flex",
    flexDirection: "column",
    backgroundImage: texture,
    backgroundSize: "5px 5px",
  },
  progress: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    height: "3px",
    backgroundColor: color.accent,
    transformOrigin: "0% 50%",
    pointerEvents: "none",
    zIndex: 90,
  },
  home: {
    height: "100dvh",
    minHeight: 0,
    overflow: "clip",
  },
  homeContent: {
    height: "100%",
    minHeight: 0,
  },
  header: {
    position: "sticky",
    top: 0,
    height: shape.header,
    flexShrink: 0,
    zIndex: 20,
  },
  headerSurface: {
    position: "relative",
    isolation: "isolate",
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) auto auto auto",
    gridTemplateRows: "max-content 0fr",
    alignItems: "center",
    justifyItems: "start",
    columnGap: { default: space.md, [media.phone]: space.xs },
    paddingBlock: space.md,
    paddingInline: { default: space.xl, [media.phone]: space.md },
    transitionProperty: "grid-template-rows",
    transitionDuration: motionToken.normal,
    transitionTimingFunction: motionToken.ease,
    "::before": {
      content: '""',
      position: "absolute",
      inset: "0 0 -16px",
      backgroundColor: "light-dark(#f4f4f5cc, #18181bcc)",
      backdropFilter: "blur(10px)",
      opacity: 0,
      zIndex: -1,
      pointerEvents: "none",
      maskImage: "linear-gradient(#000 0 calc(100% - 36px), transparent 100%)",
      transitionProperty: "opacity",
      transitionDelay: "80ms",
      transitionDuration: motionToken.normal,
      transitionTimingFunction: motionToken.ease,
    },
  },
  homeHeader: {
    gridTemplateColumns: {
      default: "minmax(0, 1fr) auto auto auto",
      [deskMedia.wide]: "minmax(0, 1fr) auto auto",
    },
  },
  headerScrolled: { "::before": { opacity: 1 } },
  headerMenu: {
    gridTemplateRows: "max-content 1fr",
    "::before": {
      opacity: 1,
      transitionDelay: "0s",
    },
  },
  themeToggle: {
    gridColumn: "-2",
    gridRow: "1",
  },
  link: {
    marginTop: {
      default: 0,
      [media.phone]: { default: 0, ":first-child": space.sm },
    },
    position: "relative",
    fontFamily: font.mono,
    fontSize: { default: font.navigation, [media.phone]: font.bodySize },
    display: "inline-flex",
    alignItems: "center",
    minHeight: shape.touch,
    color: {
      default: color.text,
      ":hover": color.accent,
      ":focus-visible": color.accent,
    },
    transition: `color ${motionToken.normal} ease`,
  },
  current: { color: color.accent },
  dot: {
    position: "absolute",
    bottom: { default: 0, [media.phone]: "auto" },
    top: { default: "auto", [media.phone]: "calc(50% - 2.5px)" },
    left: { default: "calc(50% - 2.5px)", [media.phone]: "-14px" },
    width: "5px",
    height: "5px",
    borderRadius: shape.round,
    backgroundColor: "currentColor",
    opacity: {
      default: 0,
      [stylex.when.ancestor(":hover", objectMarker)]: 1,
      [stylex.when.ancestor(":focus-visible", objectMarker)]: 1,
    },
    transition: `opacity ${motionToken.normal} ease`,
  },
  currentDot: { opacity: 1 },
  content: { display: "flex", flexDirection: "column", minHeight: "100svh" },
  main: { flexGrow: 1, minHeight: 0 },
  skip: {
    position: "fixed",
    left: space.md,
    top: space.md,
    zIndex: 110,
    padding: space.md,
    backgroundColor: color.surface,
    transform: { default: "translateY(-200%)", ":focus": "translateY(0)" },
  },
  hidden: { visibility: "hidden", pointerEvents: "none" },
});
