"use client";
import * as stylex from "@stylexjs/stylex";

import { usePlayback } from "#hooks/audio/playback.hook";
import { color } from "#site/design/tokens/color.stylex";
import { shape } from "#site/design/tokens/layout.stylex";
import { font } from "#site/design/tokens/typography.stylex";

import { foundation } from "../../_design/foundation.style";
import { recordMaterial } from "../../_design/materials.stylex";
import { recordMarker } from "../../_design/object-feedback.stylex";
import { RecordControls } from "./record-controls.component";
import { RecordDeck } from "./record-deck.component";
import { RecordSpectrum } from "./record-spectrum.component";
const styles = stylex.create({
  root: {
    position: "relative",
    width: "100%",
    maxWidth: "100%",
    textAlign: "center",
  },
  empty: {
    marginTop: "24px",
    color: `light-dark(${color.secondary}, ${recordMaterial.text})`,
    fontFamily: font.mono,
    fontSize: font.small,
  },
  button: {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    padding: 0,
    borderWidth: 0,
    borderRadius: shape.round,
    backgroundColor: "transparent",
    outline: "none",
  },
});
export function RecordPlayer() {
  const player = usePlayback();
  const playing = player?.state === "playing";
  return (
    <section
      {...stylex.props(styles.root, recordMarker)}
      aria-label={
        player ? `${player.track.title} — ${player.track.artist}` : "Music"
      }
      data-playing={playing}
    >
      <RecordDeck playing={playing}>
        {player?.mediaRequested && (
          <RecordSpectrum
            audioRef={player.audioRef}
            playing={playing}
            sample={player.sampleSpectrum}
          />
        )}
        <button
          type="button"
          {...stylex.props(styles.button, foundation.focus)}
          aria-label={
            player
              ? player.active
                ? "Pause music"
                : "Play music"
              : player === undefined
                ? "Loading recordings"
                : "No recordings yet"
          }
          aria-pressed={player?.active ?? false}
          aria-describedby={player ? "record-status" : undefined}
          disabled={!player}
          onClick={player?.toggle}
        />
        {player && (
          <RecordControls
            title={player.track.title}
            active={player.active}
            toggle={player.toggle}
            position={player.position}
            duration={player.duration}
            previous={player.previous}
            next={player.next}
            seek={player.seek}
          />
        )}
      </RecordDeck>
      {player ? (
        <output id="record-status" {...stylex.props(foundation.srOnly)}>
          {statusLabels[player.state]}
        </output>
      ) : (
        <p {...stylex.props(styles.empty)}>
          {player === undefined ? "Loading recordings…" : "No recordings yet."}
        </p>
      )}
    </section>
  );
}
const statusLabels = {
  idle: "Music paused",
  loading: "Finding the first note…",
  playing: "Music playing",
  blocked: "Music paused",
  error: "Audio unavailable",
};
