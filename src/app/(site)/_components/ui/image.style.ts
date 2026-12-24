import * as stylex from "@stylexjs/stylex";

import { color } from "#site/design/tokens/color.stylex";
import { media, shape } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";

import { viewer, lightbox } from "./image.stylex";

const sunrise = stylex.keyframes({
  "0%": { transform: "translateY(0px)", opacity: 0.65 },
  "50%": { transform: "translateY(-1.5px)", opacity: 1 },
  "100%": { transform: "translateY(0px)", opacity: 0.65 },
});
const fadeIn = stylex.keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });

export const styles = stylex.create({
  root: {
    position: "relative",
    width: "100%",
    transitionProperty:
      "color, background-color, border-color, opacity, box-shadow, transform, translate, scale",
    transitionDuration: motionToken.fast,
    transitionTimingFunction: "ease",
  },
  framed: {
    borderTopLeftRadius: shape.control,
    borderTopRightRadius: shape.control,
    borderBottomRightRadius: shape.control,
    borderBottomLeftRadius: shape.control,
    borderTopWidth: shape.fine,
    borderRightWidth: shape.fine,
    borderBottomWidth: shape.fine,
    borderLeftWidth: shape.fine,
    borderTopStyle: "solid",
    borderRightStyle: "solid",
    borderBottomStyle: "solid",
    borderLeftStyle: "solid",
    borderTopColor: {
      default: color.line,
      ":hover": color.borderStrong,
    },
    borderRightColor: {
      default: color.line,
      ":hover": color.borderStrong,
    },
    borderBottomColor: {
      default: color.line,
      ":hover": color.borderStrong,
    },
    borderLeftColor: {
      default: color.line,
      ":hover": color.borderStrong,
    },
    backgroundColor: color.surfaceMuted,
  },
  unframed: {
    borderTopLeftRadius: "0",
    borderTopRightRadius: "0",
    borderBottomRightRadius: "0",
    borderBottomLeftRadius: "0",
    borderTopStyle: "none",
    borderRightStyle: "none",
    borderBottomStyle: "none",
    borderLeftStyle: "none",
    backgroundColor: "transparent",
  },
  fixedSize: {
    aspectRatio: "1",
  },
  preview: {
    overflow: "hidden",
  },
  button: {
    position: "relative",
    cursor: { default: "pointer", ":disabled": "default" },
  },
  fluidButton: {
    display: "block",
    minWidth: "100%",
  },
  fixedButton: {
    height: "100%",
    width: "100%",
  },
  image: {
    display: "block",
    height: "auto",
    maxWidth: "none",
  },
  thumbnailImage: {
    display: "block",
    height: "100%",
    width: "100%",
  },
  fluidImage: {
    width: "100%",
    maxWidth: "100%",
  },
  contain: {
    objectFit: "contain",
  },
  cover: {
    objectFit: "cover",
  },
  placeholder: {
    position: "absolute",
    inset: 0,
    display: "grid",
    placeItems: "center",
    pointerEvents: "none",
    color: color.muted,
    backgroundColor: color.surfaceMuted,
  },
  sun: {
    animationName: { default: sunrise, [media.reduce]: "none" },
    animationDuration: motionToken.wave,
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
  },
  reserveSpace: { minHeight: "48px" },
  pendingImage: { opacity: 0 },
  reveal: {
    animationName: { default: fadeIn, [media.reduce]: "none" },
    animationDuration: motionToken.fast,
    animationTimingFunction: "ease-out",
  },
  hoverZoom: {
    transitionProperty: "transform, translate, scale",
    transitionDuration: motionToken.fast,
    transitionTimingFunction: "ease",
    scale: {
      default: null,
      [stylex.when.ancestor(":hover", lightbox)]: 1.05,
    },
  },
  overlay: {
    pointerEvents: "none",
    position: "absolute",
    top: "0px",
    right: "0px",
    bottom: "0px",
    left: "0px",
    backgroundColor: {
      default: "transparent",
      [stylex.when.ancestor(":hover", lightbox)]:
        `color-mix(in srgb, ${viewer.canvas} 10%, transparent)`,
    },
    transitionProperty:
      "color, background-color, border-color, text-decoration-color",
    transitionDuration: motionToken.fast,
    transitionTimingFunction: "ease",
  },
});
