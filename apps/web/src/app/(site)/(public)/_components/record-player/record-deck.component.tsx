import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";

import { media, shape } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";

import { objectShadow, recordMaterial } from "../../_design/materials.stylex";

const spin = stylex.keyframes({
  from: { transform: "rotate(0deg)" },
  to: { transform: "rotate(360deg)" },
});
const styles = stylex.create({
  deck: { position: "relative", paddingRight: "60px" },
  platter: { position: "relative", display: "block", aspectRatio: "1" },
  disc: {
    position: "absolute",
    inset: 0,
    borderRadius: shape.round,
    backgroundColor: recordMaterial.vinyl,
    backgroundImage: `repeating-radial-gradient(circle, transparent 0 2px, ${recordMaterial.grooves} 3px, transparent 4px), ${recordMaterial.sheen}`,
    boxShadow: objectShadow.lifted,
    borderWidth: "3px",
    borderStyle: "solid",
    borderColor: `${recordMaterial.vinyl}`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    animationName: spin,
    animationDuration: "8s",
    animationTimingFunction: "linear",
    animationIterationCount: "infinite",
    animationPlayState: "paused",
  },
  spinning: {
    animationPlayState: { default: "running", [media.reduce]: "paused" },
  },
  hole: {
    width: "58px",
    height: "58px",
    backgroundColor: recordMaterial.mark,
    borderRadius: shape.round,
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: recordMaterial.label,
    display: "grid",
    placeItems: "center",
    position: "absolute",
    left: "50%",
    top: "50%",
    transform: "translate(-50%, -50%)",
    color: recordMaterial.vinyl,
    pointerEvents: "none",
  },
  spindle: {
    width: "7px",
    height: "7px",
    borderRadius: shape.round,
    backgroundColor: recordMaterial.vinyl,
  },
  arm: {
    pointerEvents: "none",
    position: "absolute",
    width: "9px",
    height: "150px",
    right: "32px",
    top: "-3px",
    borderRadius: "5px",
    backgroundImage: recordMaterial.tonearm,
    boxShadow: objectShadow.detail,
    transform: "rotate(-12deg)",
    transformOrigin: "50% 12px",
    transitionProperty: "transform",
    transitionDuration: { default: motionToken.slow, [media.reduce]: "0s" },
    transitionTimingFunction: motionToken.ease,
  },
  armPlaying: { transform: "rotate(24deg)" },
  pivot: {
    position: "absolute",
    top: "-9px",
    left: "-9px",
    width: "27px",
    height: "27px",
    borderRadius: shape.round,
    backgroundImage: recordMaterial.pivot,
    boxShadow: objectShadow.contact,
  },
  needle: {
    position: "absolute",
    bottom: "-9px",
    left: "-2px",
    width: "13px",
    height: "27px",
    backgroundColor: recordMaterial.label,
    borderRadius: "3px",
    transform: "rotate(-12deg)",
  },
});
export function RecordDeck({
  playing,
  children,
}: Readonly<{ playing: boolean; children?: ReactNode }>) {
  return (
    <div {...stylex.props(styles.deck)}>
      <div {...stylex.props(styles.platter)}>
        <span
          aria-hidden="true"
          {...stylex.props(styles.disc, playing && styles.spinning)}
        />
        <span aria-hidden="true" {...stylex.props(styles.hole)}>
          <span {...stylex.props(styles.spindle)} />
        </span>
        {children}
      </div>
      <span
        aria-hidden="true"
        {...stylex.props(styles.arm, playing && styles.armPlaying)}
      >
        <i {...stylex.props(styles.pivot)} />
        <i {...stylex.props(styles.needle)} />
      </span>
    </div>
  );
}
