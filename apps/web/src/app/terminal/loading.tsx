import * as stylex from "@stylexjs/stylex";

import { spinner } from "#terminal/design/common.style";
import { ansi } from "#terminal/design/tokens/terminal.stylex";

const styles = stylex.create({
  indicator: {
    display: "inline-flex",
    color: ansi.dim,
    gap: "1ch",
  },
});

export default function Loading() {
  return (
    <output aria-label="Loading">
      <span aria-hidden="true" {...stylex.props(styles.indicator)}>
        [
        <span {...stylex.props(spinner.cell)}>
          <span {...stylex.props(spinner.frames)}>{"|/-\\|"}</span>
        </span>
        ]
      </span>
    </output>
  );
}
