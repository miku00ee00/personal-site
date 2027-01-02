"use client";
import * as stylex from "@stylexjs/stylex";

import { useRequiredContext } from "#hooks/required-context.hook";
import { REPOSITORY_URL, ROUTES } from "#modules/routes/routes.const";
import { SiteContext } from "#site/components/site-context.const";
import { Magnetic } from "#site/components/ui/magnetic.component";
import { color } from "#site/design/tokens/color.stylex";
import { media, shape, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { foundation } from "../../_design/foundation.style";
import { signature } from "../../_design/object-feedback.stylex";
import { PublicLink } from "./public-link.component";
import { useSignatureSize } from "./signature-size.hook";

const styles = stylex.create({
  root: {
    display: "inline-flex",
    alignItems: "center",
    minHeight: shape.touch,
    fontFamily: font.mono,
    fontSize: {
      default: font.navigation,
      [media.phone]: `clamp(${font.small}, 3.5vw, ${font.bodySize})`,
    },
    color: color.text,
    whiteSpace: "nowrap",
  },
  home: {
    display: "inline-flex",
    alignItems: "center",
    minHeight: shape.touch,
    gap: { default: space.xs, [media.phone]: space.xxs },
  },
  repository: {
    marginInlineStart: "1ch",
    lineHeight: shape.touch,
    textDecorationLine: {
      default: "none",
      ":hover": "underline",
      ":focus-visible": "underline",
    },
    textDecorationStyle: "wavy",
    textDecorationThickness: "1px",
    textDecorationColor: color.muted,
    textUnderlineOffset: "0.25em",
  },
  credit: {
    display: { default: "inline-flex", "@media (max-width: 359px)": "none" },
  },
  copyright: {
    display: "inline-block",
    fontSize: "20px",
    transform: {
      default: "rotate(0deg)",
      [stylex.when.ancestor(":hover", signature)]: "rotate(360deg)",
      [stylex.when.ancestor(":has(:focus-visible)", signature)]:
        "rotate(360deg)",
    },
    transitionProperty: "transform",
    transitionDuration: motionToken.slow,
    transitionTimingFunction: motionToken.ease,
  },
  words: {
    position: "relative",
    display: "inline-block",
    overflow: "hidden",
    height: "1.65em",
    transitionProperty: "width",
    transitionDuration: motionToken.slow,
    transitionTimingFunction: motionToken.ease,
  },
  wordWidth: (code: string, design: string) => ({
    width: {
      default: code,
      [stylex.when.ancestor(":hover", signature)]: design,
      [stylex.when.ancestor(":has(:focus-visible)", signature)]: design,
    },
  }),
  byline: {
    fontFamily: font.mono,
    fontSize: "0.95em",
    fontWeight: font.medium,
  },
  word: {
    position: "absolute",
    top: 0,
    left: 0,
    lineHeight: 1,
    height: "100%",
    width: "max-content",
    display: "flex",
    alignItems: "center",
    transitionProperty: "transform, opacity",
    transitionDuration: motionToken.slow,
    transitionTimingFunction: motionToken.ease,
  },
  code: {
    fontFamily: font.mono,
    fontSize: "0.95em",
    fontStyle: "normal",
    fontWeight: font.medium,
    transform: {
      default: "translateY(0)",
      [stylex.when.ancestor(":hover", signature)]: "translateY(100%)",
      [stylex.when.ancestor(":has(:focus-visible)", signature)]:
        "translateY(100%)",
    },
    opacity: {
      default: 1,
      [stylex.when.ancestor(":hover", signature)]: 0,
      [stylex.when.ancestor(":has(:focus-visible)", signature)]: 0,
    },
  },
  design: {
    fontFamily: font.artistic,
    fontSize: "1.4em",
    fontStyle: "italic",
    fontWeight: font.medium,
    letterSpacing: "-0.04em",
    transform: {
      default: "translateY(-100%)",
      [stylex.when.ancestor(":hover", signature)]: "translateY(0)",
      [stylex.when.ancestor(":has(:focus-visible)", signature)]:
        "translateY(0)",
    },
    opacity: {
      default: 0,
      [stylex.when.ancestor(":hover", signature)]: 1,
      [stylex.when.ancestor(":has(:focus-visible)", signature)]: 1,
    },
  },
});
export function HomeSignature({ current }: Readonly<{ current: boolean }>) {
  const { name: author } = useRequiredContext(SiteContext);
  const size = useSignatureSize();

  return (
    <div {...stylex.props(styles.root, signature)}>
      <PublicLink
        href={ROUTES.HOME}
        aria-label="Home"
        aria-current={current ? "page" : undefined}
        {...stylex.props(styles.home, foundation.focus)}
      >
        <Magnetic compact>
          <span aria-hidden="true" {...stylex.props(styles.copyright)}>
            ©
          </span>
          <span
            aria-hidden="true"
            {...stylex.props(
              styles.words,
              styles.credit,
              styles.wordWidth(size.width.code, size.width.design),
            )}
          >
            <span ref={size.code} {...stylex.props(styles.word, styles.code)}>
              code
            </span>
            <span
              ref={size.design}
              {...stylex.props(styles.word, styles.design)}
            >
              design
            </span>
          </span>
          <span
            aria-hidden="true"
            {...stylex.props(styles.byline, styles.credit)}
          >
            by
          </span>
        </Magnetic>
      </PublicLink>
      <a
        href={REPOSITORY_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${author} — open the site repository on GitHub in a new tab`}
        title="View the site repository on GitHub"
        {...stylex.props(styles.byline, styles.repository, foundation.focus)}
      >
        {author}
      </a>
    </div>
  );
}
