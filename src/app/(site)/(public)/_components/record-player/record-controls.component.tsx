import * as stylex from "@stylexjs/stylex";
import { useAtom } from "jotai";

import { formatPlaybackTime } from "#lib/shared/audio/record-session.helper";

import { foundation } from "../../_design/foundation.style";
import { styles } from "./record-controls.style";
import { RecordMode } from "./record-mode.component";
import { recordControlsPinnedAtom } from "./record-preferences.atom";
import { RecordSeek } from "./record-seek.component";

export function RecordControls({
  title,
  active,
  toggle,
  position,
  duration,
  previous,
  next,
  seek,
}: Readonly<{
  title: string;
  active: boolean;
  toggle: () => void;
  position: number;
  duration: number;
  previous: () => void;
  next: () => void;
  seek: (position: number) => void;
}>) {
  const [pinned, setPinned] = useAtom(recordControlsPinnedAtom);
  return (
    <fieldset
      {...stylex.props(styles.root, pinned && styles.pinned)}
      aria-label="Record controls"
    >
      <RecordSeek
        title={title}
        position={position}
        duration={duration}
        seek={seek}
        pinned={pinned}
      />
      <button
        type="button"
        aria-label="Previous track"
        onClick={previous}
        {...stylex.props(
          styles.button,
          styles.previous,
          foundation.focus,
          styles.interactive,
          pinned && styles.pinnedInteractive,
        )}
      >
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          {...stylex.props(styles.icon)}
        >
          <path d="M3 3H5V13H3ZM13 3V13L5 8Z" />
        </svg>
      </button>
      <button
        type="button"
        aria-label={pinned ? "Unpin record controls" : "Pin record controls"}
        aria-pressed={pinned}
        onClick={() => setPinned((value) => !value)}
        {...stylex.props(
          styles.button,
          styles.pin,
          foundation.focus,
          styles.interactive,
          pinned && styles.pinnedInteractive,
        )}
      >
        <svg
          viewBox="0 0 20 20"
          aria-hidden="true"
          {...stylex.props(styles.pinIcon, pinned && styles.pinnedIcon)}
        >
          <path d="M7 3h6l-1 5 3 3v2H5v-2l3-3-1-5ZM10 13v4" />
        </svg>
      </button>
      <button
        type="button"
        aria-label={active ? "Pause music" : "Play music"}
        aria-pressed={active}
        onClick={toggle}
        {...stylex.props(
          styles.button,
          styles.play,
          foundation.focus,
          styles.interactive,
          pinned && styles.pinnedInteractive,
        )}
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          {...stylex.props(styles.icon)}
        >
          <path d={active ? "M6 5h4v14H6zM14 5h4v14h-4z" : "M8 4v16l12-8z"} />
        </svg>
      </button>
      <RecordMode
        xstyle={[
          styles.button,
          styles.mode,
          styles.interactive,
          pinned && styles.pinnedInteractive,
        ]}
        iconStyle={styles.pinIcon}
      />
      <button
        type="button"
        aria-label="Next track"
        onClick={next}
        {...stylex.props(
          styles.button,
          styles.next,
          foundation.focus,
          styles.interactive,
          pinned && styles.pinnedInteractive,
        )}
      >
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          {...stylex.props(styles.icon, styles.reverse)}
        >
          <path d="M3 3H5V13H3ZM13 3V13L5 8Z" />
        </svg>
      </button>
      <span aria-hidden="true" {...stylex.props(styles.time)}>
        {formatPlaybackTime(position)} / {formatPlaybackTime(duration)}
      </span>
    </fieldset>
  );
}
