import * as stylex from "@stylexjs/stylex";

import { color } from "#site/design/tokens/color.stylex";
import { layer, media, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { siteLayout } from "../../../_design/layout.stylex";

export const tocWideQuery = "(min-width: 1280px)";
export const tocExpandDurationMs = 440;

const wide = `@media ${tocWideQuery}`;
const top = "var(--toc-top, 50dvh)";
const expandedWidth = "min(304px, calc(100vw - 48px))";
const desktopLeft = `calc(50% + ${siteLayout.readingWidth} / 2 + ${space.md})`;
const desktopWidth = `min(232px, calc(50vw - ${siteLayout.readingWidth} / 2 - ${space.md} - ${space.lg}))`;
const availableHeight = "var(--toc-available-height, calc(100dvh - 120px))";

export const tocStyles = stylex.create({
  root: {
    position: "fixed",
    top,
    right: { default: "8px", [wide]: "auto" },
    left: { default: "auto", [wide]: desktopLeft },
    width: { default: "32px", [wide]: desktopWidth },
    maxHeight: availableHeight,
    paddingInline: { default: 0, [wide]: space.sm },
    isolation: "isolate",
    zIndex: 15,
    contain: "layout style",
  },
  surface: {
    position: "absolute",
    inset: "-16px -8px -16px -24px",
    backgroundImage: `linear-gradient(90deg, transparent, ${color.canvas} 24px)`,
    opacity: 0,
    pointerEvents: "none",
    transformOrigin: "0 0",
    zIndex: -1,
  },
  surfaceExpanded: { opacity: 1, insetBlock: 0, right: 0 },
  height: (count: number) => ({
    "--toc-compact-row-height": `min(18px, calc(${availableHeight} / ${count}))`,
    height: {
      default: `min(${count * 18}px, ${availableHeight})`,
      [wide]: "auto",
    },
  }),
  expanded: {
    right: 0,
    top: 0,
    height: "100dvh",
    maxHeight: "100dvh",
    paddingBlock: 0,
    zIndex: layer.navigation,
    width: expandedWidth,
    paddingInline: space.md,
  },
  trigger: {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    padding: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    cursor: "pointer",
    zIndex: 2,
    display: { default: "block", [wide]: "none" },
  },
  triggerHidden: { pointerEvents: "none", opacity: 0 },
  navigation: {
    maxHeight: {
      default: availableHeight,
      [wide]: availableHeight,
    },
    overflowY: { default: "clip", [wide]: "auto" },
    overflowX: { default: "clip", [wide]: "hidden" },
    overscrollBehavior: "contain",
    overflowAnchor: "none",
    scrollbarWidth: "none",
    "::-webkit-scrollbar": { display: "none" },
  },
  navigationExpanded: {
    height: "100dvh",
    maxHeight: "100dvh",
    overflowY: "auto",
    overflowX: "hidden",
  },
  list: { listStyleType: "none", margin: 0, padding: 0 },
  row: {
    position: "relative",
    height: {
      default: "var(--toc-compact-row-height)",
      [wide]: "30px",
    },
  },
  rowExpanded: {
    height: { default: "32px", [media.phone]: "40px" },
  },
  link: {
    display: "flex",
    alignItems: "center",
    position: "relative",
    height: "100%",
    width: "100%",
    color: { default: color.muted, ":hover": color.accentText },
    fontSize: font.control,
    lineHeight: 1.5,
    textDecoration: "none",
  },
  indicator: (strength: number) => ({
    position: "absolute",
    left: 0,
    top: 0,
    width: "1px",
    height: {
      default: "min(2px, calc(var(--toc-compact-row-height) / 3))",
      [wide]: "1px",
    },
    transformOrigin: "0 0",
    transform: {
      default: `translate(${16 - (10 + 18 * strength) / 2}px, calc((var(--toc-compact-row-height) - min(2px, calc(var(--toc-compact-row-height) / 3))) / 2)) scaleX(${10 + 18 * strength})`,
      [wide]: "scaleY(30)",
    },
    opacity: { default: 0.24 + 0.76 * strength, [wide]: 1 },
    backgroundColor: { default: color.text, [wide]: color.line },
    transitionProperty: "transform, opacity",
    transitionDuration: {
      default: `${tocExpandDurationMs}ms`,
      [media.reduce]: "0s",
    },
    transitionTimingFunction: motionToken.ease,
    pointerEvents: "none",
  }),
  indicatorExpanded: {
    height: "1px",
    transform: { default: "scaleY(32)", [media.phone]: "scaleY(40)" },
    opacity: 1,
    backgroundColor: color.line,
  },
  indicatorCurrent: {
    backgroundColor: { default: color.text, [wide]: color.accent },
  },
  indicatorCurrentExpanded: { backgroundColor: color.accent },
  text: (depth: number) => ({
    paddingLeft: `${12 + depth * 12}px`,
    paddingRight: space.xs,
    display: "block",
    maxHeight: "100%",
    width: "100%",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    opacity: { default: 0, [wide]: 1 },
    transform: { default: "translateX(16px)", [wide]: "none" },
    transitionProperty: "opacity, transform",
    transitionDuration: { default: motionToken.normal, [media.reduce]: "0s" },
    transitionTimingFunction: motionToken.ease,
    pointerEvents: "none",
  }),
  textExpanded: (order: number) => ({
    opacity: 1,
    transform: "none",
    transitionDelay: {
      default: `${60 + Math.min(order, 10) * 12}ms`,
      [media.reduce]: "0s",
    },
  }),
  current: { color: color.accentText, fontWeight: font.medium },
});
