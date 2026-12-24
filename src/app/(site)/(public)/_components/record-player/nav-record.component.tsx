"use client";
import * as stylex from "@stylexjs/stylex";
import { Disc3, Pause, Play, SkipBack, SkipForward } from "lucide-react";

import { usePlayback } from "#hooks/audio/playback.hook";
import { formatPlaybackTime } from "#lib/shared/audio/playback.helper";
import { color } from "#site/design/tokens/color.stylex";
import { media, shape, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { foundation } from "../../_design/foundation.style";
import { deskMedia } from "../../_design/layout.stylex";
import { useWideDesk } from "../../_hooks/wide-desk.hook";
import type { useDeskMenu } from "../layout/desk-menu.hook";
import { RecordMode } from "./record-mode.component";
import { RecordSpectrum } from "./record-spectrum.component";

const styles = stylex.create({
  root: { display: "contents" },
  trigger: { position: "relative", gridRow: "1", gridColumn: "2" },
  icon: { position: "relative", display: "grid", placeItems: "center" },
  home: { display: { default: "contents", [deskMedia.wide]: "none" } },
  control: {
    display: "inline-grid",
    placeItems: "center",
    height: shape.touch,
    width: shape.touch,
    borderWidth: 0,
    borderRadius: shape.round,
    backgroundColor: "transparent",
    color: { default: color.text, ":hover": color.accent },
    padding: 0,
  },
  panel: {
    gridRow: "2",
    gridColumnEnd: "-1",
    gridColumnStart: "1",
    justifySelf: "stretch",
    alignSelf: "stretch",
    minWidth: 0,
    minHeight: 0,
    maxHeight: `calc(100dvh - ${shape.header})`,
    overflowY: "auto",
    overscrollBehavior: "contain",
    fontFamily: font.mono,
    fontSize: font.small,
    overflowWrap: "anywhere",
    visibility: "hidden",
    opacity: 0,
    transform: { default: "translateY(-6px)", [media.reduce]: "none" },
    transitionProperty: "opacity, transform, visibility",
    transitionDuration: { default: motionToken.normal, [media.reduce]: "0s" },
    transitionTimingFunction: motionToken.ease,
  },
  panelOpen: { visibility: "visible", opacity: 1, transform: "none" },
  panelBody: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) auto",
    alignItems: "center",
    columnGap: space.md,
    rowGap: space.xxs,
    paddingTop: space.sm,
  },
  title: {
    gridRow: "1",
    gridColumnStart: "1",
    gridColumnEnd: { default: "2", [media.phone]: "-1" },
    fontFamily: font.display,
    fontSize: font.large,
    lineHeight: 1.3,
  },
  artist: { gridRow: "2", gridColumn: "1", color: color.secondary },
  controls: {
    gridRowStart: { default: "1", [media.phone]: "2" },
    gridRowEnd: "3",
    gridColumn: "2",
    display: "flex",
    justifyContent: "flex-end",
    columnGap: space.xs,
  },
  timeline: {
    gridColumnStart: "1",
    gridColumnEnd: "-1",
    display: "grid",
    alignItems: "center",
    gridTemplateColumns: "minmax(0, 1fr) auto",
    columnGap: space.sm,
  },
  seek: {
    width: "100%",
    minWidth: 0,
    margin: 0,
    accentColor: color.accent,
    display: "block",
  },
  time: {
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
    color: color.secondary,
  },
});
export function NavRecord({
  home,
  menu,
}: Readonly<{ home: boolean; menu: ReturnType<typeof useDeskMenu> }>) {
  const player = usePlayback();
  const wide = useWideDesk();
  const playing = player?.state === "playing";
  if (home && wide) return null;
  return (
    <div
      {...stylex.props(styles.root, home && styles.home)}
      onPointerEnter={(event) => menu.enter("music", event)}
    >
      <button
        type="button"
        aria-label="Music player"
        aria-expanded={menu.musicOpen}
        aria-controls="nav-record-panel"
        ref={menu.musicTrigger}
        onClick={(event) => menu.toggle("music", event)}
        onKeyDown={(event) => menu.keyDown("music", event)}
        {...stylex.props(styles.control, styles.trigger, foundation.focus)}
      >
        <span aria-hidden="true" {...stylex.props(styles.icon)}>
          <Disc3 size={22} strokeWidth={1.75} />
          {player && (
            <RecordSpectrum
              compact
              audioRef={player.audioRef}
              playing={playing}
              src={player.track.spectrumSrc}
            />
          )}
        </span>
      </button>
      <section
        id="nav-record-panel"
        aria-label="Music player controls"
        hidden={menu.open}
        aria-hidden={!menu.musicOpen}
        inert={!menu.musicOpen}
        data-lenis-prevent
        {...stylex.props(styles.panel, menu.musicOpen && styles.panelOpen)}
      >
        <div {...stylex.props(styles.panelBody)}>
          {player ? (
            <>
              <p {...stylex.props(styles.title)}>{player.track.title}</p>
              <p {...stylex.props(styles.artist)}>{player.track.artist}</p>
              <div {...stylex.props(styles.controls)}>
                <button
                  type="button"
                  aria-label="Previous track"
                  onClick={player.previous}
                  {...stylex.props(styles.control, foundation.focus)}
                >
                  <SkipBack size={17} />
                </button>
                <button
                  type="button"
                  aria-label={player.active ? "Pause music" : "Play music"}
                  onClick={player.toggle}
                  {...stylex.props(styles.control, foundation.focus)}
                >
                  {player.active ? <Pause size={20} /> : <Play size={20} />}
                </button>
                <button
                  type="button"
                  aria-label="Next track"
                  onClick={player.next}
                  {...stylex.props(styles.control, foundation.focus)}
                >
                  <SkipForward size={17} />
                </button>
                <RecordMode xstyle={styles.control} />
              </div>
              <div {...stylex.props(styles.timeline)}>
                <input
                  type="range"
                  aria-label="Playback position"
                  aria-valuetext={formatPlaybackTime(player.position)}
                  min={0}
                  max={player.duration}
                  step="0.1"
                  value={player.position}
                  onChange={(event) =>
                    player.seek(event.currentTarget.valueAsNumber)
                  }
                  {...stylex.props(styles.seek, foundation.focus)}
                />
                <span {...stylex.props(styles.time)}>
                  {formatPlaybackTime(player.position)} /{" "}
                  {formatPlaybackTime(player.duration)}
                </span>
              </div>
              {player.state === "error" && <output>Audio unavailable</output>}
            </>
          ) : (
            <p>
              {player === undefined
                ? "Loading recordings…"
                : "No recordings yet."}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
