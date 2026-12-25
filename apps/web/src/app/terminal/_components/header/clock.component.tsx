import * as stylex from "@stylexjs/stylex";

import { common } from "../../_design/common.style";
import { useClock } from "./clock.hook";

const styles = stylex.create({
  clock: {
    fontSize: "0.9em",
    display: { default: null, "@container terminal (width < 320px)": "none" },
  },
});

export const Clock = ({ reading }: Readonly<{ reading: boolean }>) => {
  const clock = useClock();
  return (
    <button
      type="button"
      onClick={clock.toggle}
      {...stylex.props(
        common.control,
        common.headerAction,
        styles.clock,
        reading && common.optional,
      )}
      aria-label={`Local time ${clock.text}. Switch to ${clock.format === "24h" ? 12 : 24}-hour time`}
    >
      <time>{clock.text}</time>
    </button>
  );
};
