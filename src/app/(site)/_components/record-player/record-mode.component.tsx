import * as stylex from "@stylexjs/stylex";
import { useAtom } from "jotai";

import type { StyleInput } from "#design/style.type";

import { foundation } from "../../_design/foundation.style";
import {
  cyclePlaybackMode,
  playbackModeLabels,
} from "./record-playback.helper";
import { playbackModeAtom } from "./record-preferences.atom";
const styles = stylex.create({
  icon: {
    width: "17px",
    height: "17px",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  },
});
export function RecordMode({
  xstyle,
  iconStyle,
}: Readonly<{ xstyle: StyleInput; iconStyle?: StyleInput }>) {
  const [mode, setMode] = useAtom(playbackModeAtom);
  return (
    <button
      type="button"
      aria-label={`Playback mode: ${playbackModeLabels[mode]}. Switch to ${playbackModeLabels[cyclePlaybackMode(mode)]}`}
      title={playbackModeLabels[mode]}
      onClick={() => setMode(cyclePlaybackMode)}
      {...stylex.props(xstyle, foundation.focus)}
    >
      <svg
        viewBox="0 0 20 20"
        aria-hidden="true"
        {...stylex.props(styles.icon, iconStyle)}
      >
        {mode === "shuffle" ? (
          <path d="M3 5h2c4 0 6 10 10 10h2m-3-3 3 3-3 3M3 15h2c1.6 0 3-1.5 4.3-3.5M11 8c1.4-2 2.6-3 4-3h2m-3-3 3 3-3 3" />
        ) : (
          <>
            <path d="M3 9V7a3 3 0 0 1 3-3h10l-3-3m3 3-3 3M17 11v2a3 3 0 0 1-3 3H4l3 3m-3-3 3-3" />
            {mode === "repeat-one" && <path d="m9 9 1-1v5m-1 0h2" />}
          </>
        )}
      </svg>
    </button>
  );
}
