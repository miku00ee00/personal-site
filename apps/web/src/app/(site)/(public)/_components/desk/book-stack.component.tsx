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
  bookFrame: { left: "-40px", top: "-12px", right: "24px", bottom: "-12px" },
  books: {
    width: "214px",
    position: "relative",
    paddingTop: "12px",
    paddingRight: "12px",
    paddingBottom: "28px",
    transitionProperty: "transform",
    transitionDuration: { default: motionToken.slow, [media.reduce]: "0s" },
    transitionTimingFunction: motionToken.ease,
  },
  bookBack: {
    position: "absolute",
    left: "-15px",
    top: "24px",
    width: {
      default: "175px",
      [deskMedia.wide]: "clamp(122px, 19.5dvh, 175px)",
    },
    height: {
      default: "217px",
      [deskMedia.wide]: "clamp(151px, 24.2dvh, 217px)",
    },
    borderTopLeftRadius: "3px",
    borderTopRightRadius: "6px",
    borderBottomRightRadius: "6px",
    borderBottomLeftRadius: "3px",
    backgroundColor: deskMaterial.bookBack,
    transform: "rotate(-12deg)",
    boxShadow: objectShadow.contact,
    borderLeftWidth: "8px",
    borderLeftStyle: "solid",
    borderLeftColor: deskMaterial.bookSpine,
  },
  book: {
    position: "relative",
    width: {
      default: "175px",
      [deskMedia.wide]: "clamp(122px, 19.5dvh, 175px)",
    },
    height: {
      default: "224px",
      [deskMedia.wide]: "clamp(156px, 25dvh, 224px)",
    },
    backgroundColor: deskMaterial.book,
    backgroundImage: deskMaterial.cloth,
    color: deskMaterial.bookInk,
    boxShadow: `inset 6px 0 8px #172d1a35, inset 9px 0 1px #ffffff18, ${objectShadow.lifted}`,
    borderTopLeftRadius: "3px",
    borderTopRightRadius: "6px",
    borderBottomRightRadius: "6px",
    borderBottomLeftRadius: "3px",
    paddingTop: { default: "24px", [deskMedia.wideShort]: "16px" },
    paddingRight: { default: "24px", [deskMedia.wideShort]: "16px" },
    paddingBottom: { default: "20px", [deskMedia.wideShort]: "14px" },
    paddingLeft: { default: "28px", [deskMedia.wideShort]: "20px" },
    transform: {
      default: "rotate(-3deg)",
      [stylex.when.ancestor(":hover", objectMarker)]:
        "translate(7px, -2px) rotate(1deg)",
      [stylex.when.ancestor(":focus-visible", objectMarker)]:
        "translate(7px, -2px) rotate(1deg)",
      [media.reduce]: "rotate(-3deg)",
    },
    transitionProperty: "transform",
    transitionDuration: { default: motionToken.slow, [media.reduce]: "0s" },
    transitionTimingFunction: motionToken.ease,
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    borderBottomWidth: "6px",
    borderBottomStyle: "double",
    borderBottomColor: `${deskMaterial.paperEdge}`,
  },
  bookIssue: {
    fontFamily: font.mono,
    fontSize: "7px",
    letterSpacing: "0.13em",
    lineHeight: 1.6,
  },
  bookTitle: {
    whiteSpace: "pre-line",
    fontFamily: font.display,
    fontSize: {
      default: "clamp(22px, 3.56dvh, 32px)",
      [deskMedia.wideShort]: "22px",
    },
    fontWeight: font.regular,
    lineHeight: 1.05,
    letterSpacing: "-0.03em",
  },
  bookAuthor: {
    fontFamily: font.mono,
    fontSize: "7px",
    letterSpacing: "0.13em",
  },
  bookmark: {
    position: "absolute",
    width: "15px",
    height: "32px",
    backgroundColor: color.accent,
    right: "19px",
    bottom: "-30px",
    clipPath: "polygon(0 0,100% 0,100% 100%,50% 75%,0 100%)",
  },
});

export function BookStack({
  name,
  config,
}: Readonly<Pick<Extract<DeskItem, { type: "books" }>, "name" | "config">>) {
  return (
    <div {...stylex.props(styles.books, objectMarker)}>
      <DeskLink
        href="/posts"
        aria-label="Browse posts"
        {...stylex.props(foundation.objectLink)}
      >
        <span {...stylex.props(styles.bookBack)} />
        <span {...stylex.props(styles.book)}>
          <span {...stylex.props(styles.bookIssue)}>{config.eyebrow}</span>
          <span {...stylex.props(styles.bookTitle)}>{config.title}</span>
          <span {...stylex.props(styles.bookAuthor)}>{config.author}</span>
          <span {...stylex.props(styles.bookmark)} />
        </span>
      </DeskLink>
      <ObjectFeedback label={name} xstyle={styles.bookFrame} />
    </div>
  );
}
