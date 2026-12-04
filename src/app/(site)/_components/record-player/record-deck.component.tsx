import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";

import {
  material,
  media,
  motionToken,
  shadow,
  shape,
} from "#design/tokens.stylex";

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
    backgroundColor: material.vinyl,
    backgroundImage: `repeating-radial-gradient(circle, transparent 0 2px, ${material.grooves} 3px, transparent 4px), ${material.vinylSheen}`,
    boxShadow: shadow.lifted,
    borderWidth: "3px",
    borderStyle: "solid",
    borderColor: `${material.vinyl}`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    animationName: spin,
    animationDuration: motionToken.record,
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
    backgroundColor: material.recordMark,
    borderRadius: shape.round,
    borderWidth: "1px",
    borderStyle: "solid",
    borderColor: material.recordLabel,
    display: "grid",
    placeItems: "center",
    position: "absolute",
    left: "50%",
    top: "50%",
    transform: "translate(-50%, -50%)",
    color: material.vinyl,
    pointerEvents: "none",
  },
  spindle: {
    width: "7px",
    height: "7px",
    borderRadius: shape.round,
    backgroundColor: material.vinyl,
  },
  arm: {
    pointerEvents: "none",
    position: "absolute",
    width: "9px",
    height: "150px",
    right: "32px",
    top: "-3px",
    borderRadius: "5px",
    backgroundImage: material.tonearm,
    boxShadow: shadow.detail,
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
    backgroundImage: material.pivot,
    boxShadow: shadow.contact,
  },
  needle: {
    position: "absolute",
    bottom: "-9px",
    left: "-2px",
    width: "13px",
    height: "27px",
    backgroundColor: material.recordLabel,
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
