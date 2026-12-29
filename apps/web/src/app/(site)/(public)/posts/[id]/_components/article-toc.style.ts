import * as stylex from "@stylexjs/stylex";

import { color } from "#site/design/tokens/color.stylex";
import { layer, media, shape, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { siteLayout } from "../../../_design/layout.stylex";

export const tocWideQuery = "(min-width: 1280px)";
const wide = `@media ${tocWideQuery}`;
const reduced = "@media (prefers-reduced-motion: reduce)";
const railWidth = "40px";
const top = `calc(${shape.header} + ${space.xxl})`;

export const tocStyles = stylex.create({
  layout: {
    display: "grid",
    gridTemplateColumns: {
      default: `1fr min(${siteLayout.articleWidth}, 100% - 20px) minmax(20px, 1fr)`,
      [wide]: `1fr ${siteLayout.articleWidth} 1fr`,
    },
    alignItems: "start",
  },
  sidebar: {
    display: { default: "none", [wide]: "flex" },
    flexDirection: "column",
    position: "sticky",
    top,
    width: "100%",
    maxWidth: "298px",
    maxHeight: `calc(100dvh - ${top} - ${space.lg})`,
    paddingInlineStart: space.sm,
    paddingInlineEnd: space.lg,
    marginTop: space.xxl,
    fontSize: "13.5px",
  },
  heading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    color: color.text,
    fontWeight: font.semibold,
    fontSize: { default: "16px", [wide]: font.control },
    marginBottom: { default: space.xs, [wide]: space.sm },
  },
  nav: {
    minHeight: 0,
    overflowY: "auto",
    overscrollBehavior: "contain",
    overflowAnchor: "none",
    paddingInlineEnd: space.xs,
    marginInlineEnd: `calc(0px - ${space.xs})`,
    lineHeight: 1.4,
    color: color.muted,
  },
  nested: {
    marginBlockEnd: space.xs,
    marginInlineStart: shape.fine,
    paddingInlineStart: "13px",
  },
  guide: {
    borderInlineStartWidth: shape.fine,
    borderInlineStartStyle: "solid",
    borderInlineStartColor: color.line,
  },
  row: {
    position: "relative",
    display: "flex",
    alignItems: "stretch",
    gap: space.xxs,
    minHeight: {
      default: shape.touch,
      [wide]: "32px",
      [media.touch]: shape.touch,
    },
  },
  link: {
    display: "flex",
    alignItems: "center",
    flex: "1",
    minWidth: 0,
    paddingBlock: "6px",
    overflowWrap: "anywhere",
    outlineOffset: "-2px",
    color: { default: color.muted, ":hover": color.accentText },
    transition: `color ${motionToken.fast} ease`,
  },
  ancestor: { color: color.text, fontWeight: font.medium },
  current: { color: color.accentText, fontWeight: font.semibold },
  indicator: {
    "::before": {
      content: '""',
      position: "absolute",
      left: "-14px",
      top: "6px",
      bottom: "6px",
      width: shape.rule,
      borderRadius: shape.pill,
      backgroundColor: color.accent,
    },
  },
  disclosure: {
    display: "grid",
    placeItems: "center",
    width: {
      default: shape.touch,
      [wide]: space.lg,
      [media.touch]: shape.touch,
    },
    flexShrink: 0,
    outlineOffset: "-2px",
    color: { default: color.muted, ":hover": color.accentText },
  },
  arrow: {
    transition: {
      default: `transform ${motionToken.fast} ${motionToken.ease}`,
      [reduced]: "none",
    },
  },
  down: { transform: "rotate(90deg)" },
  compact: {
    position: "fixed",
    insetBlock: 0,
    right: 0,
    width: "min(324px, calc(100vw - 48px))",
    zIndex: 15,
    pointerEvents: "none",
    isolation: "isolate",
    display: { default: "block", [wide]: "none" },
  },
  engaged: { pointerEvents: "auto", zIndex: layer.navigation },
  rail: (count: number) => ({
    position: "absolute",
    insetBlock: 0,
    marginBlock: "auto",
    width: railWidth,
    "--toc-mark-height": `min(2px, ${100 / (count * 3)}%)`,
    height: `clamp(${shape.touch}, ${count * 18}px, 100dvh - 2 * (${shape.header} + ${space.md}))`,
  }),
  trigger: {
    right: 0,
    pointerEvents: "auto",
    backgroundColor: "transparent",
    outlineOffset: "-3px",
  },
  triggerHidden: { pointerEvents: "none" },
  // The rail and drawer travel together, with one continuously reversible transform.
  track: {
    position: "absolute",
    inset: 0,
    transform: "translateX(100%)",
    transition: {
      default: "transform 250ms cubic-bezier(.4, 0, .25, 1)",
      [reduced]: "none",
    },
    pointerEvents: "none",
    "::before": {
      content: '""',
      position: "absolute",
      inset: "0 -8px 0 0",
      backgroundColor: color.canvas,
    },
  },
  trackOpen: {
    transform: "translateX(0%)",
    transition: {
      default: "transform 380ms cubic-bezier(.22, .92, .28, 1.035)",
      [reduced]: "none",
    },
  },
  marks: {
    right: "100%",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-around",
    alignItems: "center",
    transform: "translateX(0) scale(1)",
    opacity: 1,
    transition: {
      default: `transform 220ms ${motionToken.ease}, opacity 140ms ease 65ms`,
      [reduced]: "none",
    },
  },
  marksOpen: {
    transform: `translateX(${railWidth}) scale(.1, 1.12)`,
    opacity: 0,
    transition: {
      default: `transform 250ms ${motionToken.ease}, opacity 150ms ease 40ms`,
      [reduced]: "none",
    },
  },
  mark: (strength: number) => ({
    width: "26px",
    height: "var(--toc-mark-height)",
    borderRadius: shape.pill,
    backgroundColor: color.text,
    opacity: 0.24 + 0.76 * strength,
    transform: `scaleX(${(10 + 16 * strength) / 26})`,
    transition: {
      default: `transform 320ms ${motionToken.ease}, opacity 240ms ease`,
      [reduced]: "none",
    },
  }),
  panel: {
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    paddingTop: `max(${space.sm}, env(safe-area-inset-top))`,
    paddingInline: "20px",
    paddingBottom: `max(${space.md}, env(safe-area-inset-bottom))`,
    fontSize: "15px",
    opacity: 0,
    transition: { default: "opacity 155ms ease-in", [reduced]: "none" },
    "::before": {
      content: '""',
      position: "absolute",
      inset: "0 100% 0 -24px",
      backgroundImage: `linear-gradient(to right, transparent, ${color.canvas} 24px)`,
      pointerEvents: "none",
      zIndex: -1,
    },
  },
  panelOpen: {
    pointerEvents: "auto",
    opacity: 1,
    transition: { default: "opacity 160ms ease", [reduced]: "none" },
  },
  close: {
    display: "grid",
    placeItems: "center",
    width: shape.touch,
    height: shape.touch,
    color: { default: color.muted, ":hover": color.accentText },
  },
});
