import * as stylex from "@stylexjs/stylex";

import { color } from "#site/design/tokens/color.stylex";
import { media, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { deskMedia } from "../../_design/layout.stylex";
import { lampIntensity } from "./lamp.stylex";

const wave = stylex.keyframes({
  "0%, 35%, 100%": { transform: "rotate(0deg)" },
  "7%, 21%": { transform: "rotate(18deg)" },
  "14%, 28%": { transform: "rotate(-10deg)" },
});
export const desk = stylex.create({
  scene: {
    position: "relative",
    width: "100%",
    maxWidth: "1440px",
    marginInline: "auto",
    containerType: "inline-size",
    containerName: "desk",
    height: "100%",
  },
  grid: {
    position: "relative",
    height: "100%",
  },
  glow: {
    position: "absolute",
    width: "min(1150px, 100%)",
    height: "100%",
    top: "-6%",
    left: "50%",
    transform: "translateX(-50%)",
    backgroundImage: `radial-gradient(ellipse, ${color.warmGlow} 0%, ${color.warmWash} 40%, transparent 70%)`,
    opacity: lampIntensity.glowOpacity,
    transitionProperty: "opacity",
    transitionDuration: { default: motionToken.slow, [media.reduce]: "0s" },
    transitionTimingFunction: "ease",
    pointerEvents: "none",
  },
  intro: {
    width: "100%",
    textAlign: "center",
    overflowWrap: "anywhere",
  },
  eyebrow: {
    display: { default: "block", [deskMedia.narrowShort]: "none" },
    fontFamily: font.mono,
    fontSize: { default: "18px", [deskMedia.compact]: font.large },
    letterSpacing: "0.05em",
    color: color.muted,
    marginBottom: { default: "10px", [deskMedia.compact]: space.md },
  },
  wave: {
    display: "inline-block",
    fontSize: { default: "23px", [deskMedia.compact]: "28px" },
    marginRight: space.xs,
    transformOrigin: "70% 75%",
    animationName: { default: wave, [media.reduce]: "none" },
    animationDuration: motionToken.wave,
    animationIterationCount: "infinite",
    animationTimingFunction: "ease-in-out",
  },
  title: {
    fontFamily: font.handwritten,
    fontSize: {
      default: "clamp(46px, 13cqw, 72px)",
      [deskMedia.wide]: "clamp(58px, 5cqw, 72px)",
      [deskMedia.wideShort]: "58px",
      [deskMedia.narrowShort]: "clamp(32px, 12dvh, 48px)",
    },
    letterSpacing: "-0.035em",
    fontWeight: font.regular,
    lineHeight: 1.25,
    outline: "none",
  },
  name: {
    display: "inline-block",
    maxWidth: "100%",
    fontWeight: font.regular,
    fontFeatureSettings: '"liga" 1, "dlig" 1',
  },
  role: {
    fontFamily: font.display,
    fontSize: { default: "17px", [deskMedia.compact]: "18px" },
    marginTop: {
      default: space.md,
      [deskMedia.wide]: "10px",
      [deskMedia.narrowShort]: 0,
    },
    marginBottom: {
      default: space.md,
      [deskMedia.wide]: "12px",
      [deskMedia.narrowShort]: 0,
    },
  },
  body: {
    fontFamily: font.mono,
    fontSize: "13px",
    lineHeight: { default: 1.8, [deskMedia.compact]: 1.95 },
    color: color.muted,
    maxWidth: "400px",
    marginInline: "auto",
  },
});
