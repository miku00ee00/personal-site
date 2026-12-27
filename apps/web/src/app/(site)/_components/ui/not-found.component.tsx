import * as stylex from "@stylexjs/stylex";

import { color } from "#site/design/tokens/color.stylex";
import { space } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

const styles = stylex.create({
  page: {
    display: "grid",
    placeItems: "center",
    minHeight: "100svh",
    position: "relative",
  },
  paper: {
    position: "absolute",
    inset: 0,
    backgroundColor: color.canvas,
    backgroundImage: `radial-gradient(ellipse min(45vw, 220px) 175px, ${color.warmWash}, transparent), radial-gradient(${color.texture} 0.6px, transparent 0.6px)`,
    backgroundSize: "auto, 5px 5px",
  },
  code: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    gap: space.xs,
    fontFamily: font.display,
    fontSize: "clamp(72px, min(26vw, 40svh), 148px)",
    lineHeight: 1,
  },
  nest: {
    aspectRatio: "1",
    height: "round(nearest, 0.82em, 16px)",
    translate: "0 0.13em",
    imageRendering: "pixelated",
    backgroundImage: 'url("/icons/sleeping.svg")',
    backgroundSize: "contain",
    backgroundRepeat: "no-repeat",
  },
});

export const NotFoundArt = () => {
  return (
    <div {...stylex.props(styles.page)}>
      <div data-paper="" {...stylex.props(styles.paper)} />
      <h1 aria-label="404" {...stylex.props(styles.code)}>
        <span>4</span>
        <span data-nest="" aria-hidden {...stylex.props(styles.nest)} />
        <span>4</span>
      </h1>
    </div>
  );
};
