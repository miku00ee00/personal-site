import * as stylex from "@stylexjs/stylex";
import * as motion from "framer-motion/m";
import type { Ref } from "react";

import { color } from "#site/design/tokens/color.stylex";
import { shape, space } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { Greeting } from "./greeting.component";
import type { Transition } from "./page-transition.helper";

const ease = [0.76, 0, 0.24, 1] as const;
const variants = {
  intro: { y: "0%" },
  covering: { y: "0%" },
  waiting: { y: "0%", transition: { duration: 0 } },
  revealing: { y: "-125%" },
};

const pulse = stylex.keyframes({
  "0%, 100%": { opacity: 1 },
  "50%": { opacity: 0.3 },
});

const styles = stylex.create({
  overlay: {
    position: "fixed",
    inset: 0,
    width: "100%",
    height: "100%",
    margin: 0,
    padding: 0,
    overflow: "clip",
    backgroundColor: "transparent",
    color: color.text,
    zIndex: 100,
    outline: "none",
  },
  intro: {
    display: { default: "block", ":is([data-history-restore] *)": "none" },
  },
  curtain: {
    position: "absolute",
    inset: 0,
    backgroundColor: color.surfaceMuted,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    willChange: "transform",
  },
  curveTop: {
    position: "absolute",
    top: "-12vh",
    height: "14vh",
    width: "100%",
    backgroundColor: color.surfaceMuted,
    borderTopLeftRadius: "50%",
    borderTopRightRadius: "50%",
    borderBottomRightRadius: 0,
    borderBottomLeftRadius: 0,
  },
  curveBottom: {
    position: "absolute",
    bottom: "-12vh",
    height: "14vh",
    width: "100%",
    backgroundColor: color.surfaceMuted,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomRightRadius: "50%",
    borderBottomLeftRadius: "50%",
  },
  word: {
    fontSize: "clamp(36px, 5vw, 62px)",
    fontWeight: font.regular,
    display: "flex",
    gap: space.lg,
    alignItems: "center",
  },
  wordDot: {
    width: "9px",
    height: "9px",
    borderRadius: shape.round,
    backgroundColor: color.text,
  },
  waiting: {
    animationName: {
      default: pulse,
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    animationDelay: "450ms",
    animationDuration: "1.4s",
    animationTimingFunction: "ease-in-out",
    animationIterationCount: "infinite",
  },
});

type Props = Readonly<{
  transition: Transition;
  curtain: Ref<HTMLDialogElement>;
  onComplete: () => void;
}>;

export const Curtain = ({ transition, curtain, onComplete }: Props) => {
  const { phase, label, presentation } = transition;
  return (
    <>
      <dialog
        ref={curtain}
        id="redesign-curtain"
        data-phase={phase}
        open
        aria-modal="true"
        aria-label={`Loading ${label}`}
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === "Tab") event.preventDefault();
        }}
        {...stylex.props(styles.overlay, phase === "intro" && styles.intro)}
      >
        <motion.div
          {...stylex.props(styles.curtain)}
          initial={presentation === "curtain" ? { y: "125%" } : false}
          variants={variants}
          animate={phase}
          transition={{
            duration: phase === "revealing" ? transition.duration : 0.4,
            ease,
          }}
          onAnimationComplete={(animation) => {
            if (
              animation === phase &&
              (phase === "covering" || phase === "revealing")
            )
              onComplete();
          }}
        >
          <span aria-hidden {...stylex.props(styles.curveTop)} />
          <span aria-hidden {...stylex.props(styles.curveBottom)} />
          <span {...stylex.props(styles.word)}>
            <i
              aria-hidden
              {...stylex.props(
                styles.wordDot,
                phase === "waiting" && styles.waiting,
              )}
            />
            {presentation === "greeting" ? <Greeting /> : label}
          </span>
        </motion.div>
      </dialog>
      <noscript>
        <style>{"#redesign-curtain{display:none!important}"}</style>
      </noscript>
    </>
  );
};
