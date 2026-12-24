"use client";
import * as stylex from "@stylexjs/stylex";

import { media, space } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { foundation } from "../../_design/foundation.style";
import { displayMaterial } from "../../_design/materials.stylex";
import { useTypewriter } from "./use-typewriter.hook";
const blink = stylex.keyframes({
  "0%, 49%": { opacity: 1 },
  "50%, 100%": { opacity: 0 },
});
const styles = stylex.create({
  root: { height: "100%" },
  prompt: {
    display: "block",
    fontSize: font.large,
    fontWeight: font.bold,
    opacity: 0.65,
  },
  text: {
    whiteSpace: "pre-wrap",
    paddingTop: space.sm,
    paddingRight: space.xxs,
  },
  cursor: {
    display: "inline-block",
    width: "8px",
    height: "15px",
    verticalAlign: "middle",
    backgroundColor: displayMaterial.phosphor,
    marginLeft: "2px",
  },
  blinking: {
    animationDuration: "1s",
    animationTimingFunction: "steps(1)",
    animationIterationCount: "infinite",
    animationName: { default: blink, [media.reduce]: "none" },
  },
});
export function DisplayTerminal({
  lines,
}: Readonly<{ lines: readonly string[] }>) {
  const writer = useTypewriter(lines);
  return (
    <div ref={writer.element} {...stylex.props(styles.root)}>
      <>
        <span aria-hidden="true" {...stylex.props(styles.prompt)}>
          &gt;_
        </span>
        <div aria-hidden="true" {...stylex.props(styles.text)}>
          <span data-testid="terminal-text">{writer.text}</span>
          <span
            {...stylex.props(styles.cursor, writer.running && styles.blinking)}
          />
        </div>
        <p {...stylex.props(foundation.srOnly)}>{lines.join(" ")}</p>
      </>
    </div>
  );
}
