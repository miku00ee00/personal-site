import * as stylex from "@stylexjs/stylex";
import { useAtom } from "jotai";

import { lampOnAtom } from "#atoms/desk/lamp.atom";
import { color } from "#site/design/tokens/color.stylex";
import { media, shape, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { foundation } from "../../_design/foundation.style";
import { deskMedia } from "../../_design/layout.stylex";
import { deskMaterial } from "../../_design/materials.stylex";
import { objectMarker } from "../../_design/object-feedback.stylex";
import { lampIntensity, lampOff } from "./lamp.stylex";

const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const fade = `opacity ${motionToken.slow} ease`;
const styles = stylex.create({
  cord: {
    position: "absolute",
    left: "calc(50% - 2px)",
    top: `calc(0px - ${shape.header})`,
    width: "4px",
    height: `calc(${shape.header} + 40px)`,
    maskImage: {
      default: "none",
      "@media (max-width: 389px)":
        "linear-gradient(transparent 48%, black 66%)",
    },
    backgroundColor: color.text,
    pointerEvents: "none",
  },
  button: {
    position: "absolute",
    top: { default: "30px", [deskMedia.narrowShort]: "4px" },
    left: "50%",
    transform: "translateX(-50%)",
    width: { default: "120px", [deskMedia.narrowShort]: "78px" },
    height: { default: "80px", [deskMedia.narrowShort]: "52px" },
    padding: 0,
    borderWidth: 0,
    borderStyle: "solid",
    backgroundColor: "transparent",
    pointerEvents: "none",
    outline: "none",
    zIndex: 10,
  },
  wash: {
    position: "fixed",
    inset: 0,
    zIndex: -1,
    pointerEvents: "none",
    backgroundImage: `radial-gradient(ellipse min(90vw, 560px) min(80vh, 600px) at 50% 26%, ${color.warmGlow}, ${color.warmWash} 45%, transparent 96%)`,
    opacity: 0,
    transition: { default: fade, [reducedMotion]: "none" },
  },
  lit: { opacity: 0.62 },
  compact: {
    // On phones, use the existing space above the title and scroll away with it.
    position: { default: "fixed", [media.phone]: "absolute" },
    top: { default: space.md, [media.phone]: shape.header },
    zIndex: { default: 21, [media.phone]: 1 },
    scrollMarginTop: shape.header,
    display: "flex",
    justifyContent: "center",
    alignItems: { default: "center", [media.phone]: "flex-start" },
    width: { default: "56px", [media.phone]: space.xxl },
    height: shape.touch,
    pointerEvents: "auto",
    borderRadius: shape.control,
    "::before": {
      content: '""',
      position: "absolute",
      top: `calc(0px - ${shape.header})`,
      bottom: "80%",
      width: shape.rule,
      backgroundColor: color.text,
      pointerEvents: "none",
      zIndex: -1,
      // The signature and music control meet here on the smallest screens.
      maskImage: {
        default: "none",
        "@media (max-width: 389px)":
          "linear-gradient(transparent 65%, black 82%)",
      },
    },
    "::after": {
      content: '""',
      position: "absolute",
      inset: { default: "-36px -65px -48px", [media.phone]: "-8px -50px" },
      backgroundImage: `radial-gradient(ellipse, ${color.warmGlow}, transparent 70%)`,
      opacity: `calc(${lampIntensity.glowOpacity} * 0.72)`,
      transition: { default: fade, [reducedMotion]: "none" },
      pointerEvents: "none",
      zIndex: -1,
    },
  },
  compactDrawing: {
    height: "auto",
    "--lamp-tilt": { [reducedMotion]: "none" },
  },
  drawing: {
    width: "100%",
    height: "100%",
    overflow: "visible",
    transformOrigin: "50% 0%",
    transform: {
      default: "rotate(0deg)",
      [stylex.when.ancestor(":hover", objectMarker)]:
        "var(--lamp-tilt, rotate(-3deg))",
      [stylex.when.ancestor(":focus-visible", objectMarker)]:
        "var(--lamp-tilt, rotate(-3deg))",
    },
    transitionProperty: "transform",
    transitionDuration: motionToken.slow,
    transitionTimingFunction: motionToken.ease,
  },
  shade: {
    fill: "light-dark(#a5513e, #8f4938)",
    pointerEvents: "visiblePainted",
  },
  neck: {
    fill: "light-dark(#733f32, #4a2b24)",
    pointerEvents: "visiblePainted",
  },
  bulb: {
    fill: "light-dark(#ffe5a2, #ffdf92)",
    opacity: lampIntensity.bulbOpacity,
    pointerEvents: "visiblePainted",
    transitionProperty: "opacity",
    transitionDuration: motionToken.slow,
    transitionTimingFunction: "ease",
  },
  highlight: { fill: deskMaterial.highlight, pointerEvents: "none" },
  hint: {
    position: "absolute",
    right: "calc(100% + 12px)",
    top: "50%",
    width: "max-content",
    maxWidth: "calc(50cqw - 76px)",
    paddingBlock: space.xs,
    paddingInline: space.sm,
    backgroundColor: "transparent",
    color: color.text,
    fontFamily: font.mono,
    fontSize: font.small,
    lineHeight: 1.5,
    textAlign: "center",
    pointerEvents: "none",
    opacity: {
      default: 0,
      [stylex.when.ancestor(":hover", objectMarker)]: 1,
      [stylex.when.ancestor(":focus-visible", objectMarker)]: 1,
    },
    transform: {
      default: "translate(8px, -50%)",
      [stylex.when.ancestor(":hover", objectMarker)]: "translate(0, -50%)",
      [stylex.when.ancestor(":focus-visible", objectMarker)]:
        "translate(0, -50%)",
    },
    transitionProperty: "opacity, transform",
    transitionDuration: motionToken.normal,
    transitionTimingFunction: motionToken.ease,
  },
});
export function DeskLamp({
  on,
  toggle,
  compact = false,
}: Readonly<{ on: boolean; toggle: () => void; compact?: boolean }>) {
  const action = on ? "Turn desk lamp off" : "Turn desk lamp on";
  return (
    <>
      {!compact && (
        <span data-bite="" {...stylex.props(styles.cord)} aria-hidden="true" />
      )}
      <button
        data-bite={compact ? undefined : ""}
        type="button"
        aria-label={compact ? "Reading light" : action}
        aria-pressed={on}
        onClick={toggle}
        {...stylex.props(
          styles.button,
          objectMarker,
          compact && styles.compact,
          compact && foundation.focus,
          compact && !on && lampOff,
        )}
      >
        <svg
          viewBox="0 0 120 80"
          aria-hidden="true"
          {...stylex.props(styles.drawing, compact && styles.compactDrawing)}
        >
          <ellipse
            cx="60"
            cy="65"
            rx="18"
            ry="12"
            {...stylex.props(styles.bulb)}
          />
          <path
            d="M49 15 V8 Q49 2 55 2 H65 Q71 2 71 8 V15Z"
            {...stylex.props(styles.neck)}
          />
          <path
            d="M3 62 C4 31 27 12 60 12 C93 12 116 31 117 62 Q117 66 112 66 H8 Q3 66 3 62Z"
            {...stylex.props(styles.shade)}
          />
          <path
            d="M13 55 C17 28 38 17 60 17 C37 23 26 38 24 55Z"
            {...stylex.props(styles.highlight)}
          />
        </svg>
        {!compact && (
          <span {...stylex.props(styles.hint)} aria-hidden="true">
            Click to turn {on ? "off" : "on"}
          </span>
        )}
      </button>
    </>
  );
}

export const ReadingLight = () => {
  const [on, setOn] = useAtom(lampOnAtom);
  return (
    <>
      <div
        aria-hidden="true"
        {...stylex.props(styles.wash, on && styles.lit)}
      />
      <DeskLamp compact on={on} toggle={() => setOn((value) => !value)} />
    </>
  );
};
