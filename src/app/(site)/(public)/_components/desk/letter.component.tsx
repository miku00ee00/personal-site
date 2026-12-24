import * as stylex from "@stylexjs/stylex";

import type { DeskItem } from "#lib/shared/desk/desk-configuration.schema";
import { color } from "#site/design/tokens/color.stylex";
import { media } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { foundation } from "../../_design/foundation.style";
import { deskMedia } from "../../_design/layout.stylex";
import { deskMaterial, objectShadow } from "../../_design/materials.stylex";
import { objectMarker } from "../../_design/object-feedback.stylex";
import { DeskLink } from "../layout/desk-navigation.component";
import { ObjectFeedback } from "../object-feedback.component";

const styles = stylex.create({
  letterFrame: { inset: "-23px" },
  letter: {
    position: "relative",
    width: "100%",
    paddingBottom: "4px",
  },
  letterFront: {
    position: "relative",
    transformOrigin: "75% 12%",
    transform: {
      default: "none",
      [media.motion]: {
        default: null,
        [media.hover]: {
          default: null,
          [stylex.when.ancestor(":hover", objectMarker)]:
            "translate(-2px, -4px) rotate(-2deg)",
        },
        [stylex.when.ancestor(":has(:focus-visible)", objectMarker)]:
          "translate(-2px, -4px) rotate(-2deg)",
      },
    },
    transitionProperty: "transform",
    transitionDuration: { default: motionToken.slow, [media.reduce]: "0s" },
    transitionTimingFunction: motionToken.ease,
  },
  letterUnder: {
    position: "absolute",
    top: "9px",
    left: "5px",
    width: "100%",
    bottom: "-5px",
    backgroundColor: deskMaterial.paperEdge,
    transform: {
      default: "rotate(2deg)",
      [media.motion]: {
        default: null,
        [media.hover]: {
          default: null,
          [stylex.when.ancestor(":hover", objectMarker)]:
            "translate(4px, 2px) rotate(4deg)",
        },
        [stylex.when.ancestor(":has(:focus-visible)", objectMarker)]:
          "translate(4px, 2px) rotate(4deg)",
      },
    },
    transitionProperty: "transform",
    transitionDuration: { default: motionToken.slow, [media.reduce]: "0s" },
    transitionTimingFunction: motionToken.ease,
    boxShadow: objectShadow.contact,
  },
  letterSheet: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    width: "100%",
    minHeight: { default: "220px", [deskMedia.wideShort]: "180px" },
    padding: { default: "22px", [deskMedia.wideShort]: "18px" },
    backgroundColor: color.surface,
    backgroundImage: deskMaterial.ruledPaper,
    boxShadow: objectShadow.lifted,
  },
  letterHeader: {
    display: "flex",
    justifyContent: "space-between",
    fontFamily: font.mono,
    fontSize: "7px",
    color: color.muted,
    letterSpacing: "0.06em",
    marginBottom: { default: "20px", [deskMedia.wideShort]: "12px" },
  },
  letterCopy: {
    whiteSpace: "pre-line",
    fontFamily: font.handwritten,
    fontSize: { default: "24px", [deskMedia.wideShort]: "22px" },
    lineHeight: 1.3,
    overflowWrap: "anywhere",
    color: color.text,
  },
  signature: {
    marginTop: "18px",
    fontFamily: font.mono,
    fontSize: "8px",
    color: color.muted,
  },
  clip: {
    position: "absolute",
    top: "-17px",
    right: "38px",
    width: "15px",
    height: "48px",
    borderWidth: "2px",
    borderStyle: "solid",
    borderColor: deskMaterial.metal,
    borderRadius: "10px",
    boxShadow: objectShadow.detail,
    transform: "rotate(12deg)",
  },
});

export function Letter({
  name,
  config,
}: Readonly<Pick<Extract<DeskItem, { type: "letter" }>, "name" | "config">>) {
  return (
    <div {...stylex.props(styles.letter, objectMarker)}>
      <span {...stylex.props(styles.letterUnder)} />
      <div {...stylex.props(styles.letterFront)}>
        <DeskLink
          href="/thoughts"
          aria-label="Read thoughts"
          {...stylex.props(foundation.objectLink, styles.letterSheet)}
        >
          <span {...stylex.props(styles.letterHeader)}>{config.heading}</span>
          <span {...stylex.props(styles.letterCopy)}>{config.body}</span>
          <span {...stylex.props(styles.signature)}>{config.signature}</span>
        </DeskLink>
        <span {...stylex.props(styles.clip)} aria-hidden="true" />
      </div>
      <ObjectFeedback label={name} xstyle={styles.letterFrame} />
    </div>
  );
}
