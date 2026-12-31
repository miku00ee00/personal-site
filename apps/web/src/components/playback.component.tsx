"use client";
import { useSetAtom } from "jotai";
import { useLayoutEffect } from "react";

import { playbackAtom } from "#atoms/audio/playback.atom";
import { useRecordPlayer } from "#hooks/audio/record-player.hook";
import type { AudioTrack } from "#modules/audio/audio.schema";

export function Playback({
  tracks,
}: Readonly<{ tracks: readonly AudioTrack[] }>) {
  return tracks.length ? <ActivePlayback tracks={tracks} /> : <EmptyPlayback />;
}
function EmptyPlayback() {
  const setPlayer = useSetAtom(playbackAtom);
  useLayoutEffect(() => {
    setPlayer(null);
  }, [setPlayer]);
  return null;
}
function ActivePlayback({
  tracks,
}: Readonly<{ tracks: readonly AudioTrack[] }>) {
  const player = useRecordPlayer(tracks);
  const setPlayer = useSetAtom(playbackAtom);
  useLayoutEffect(() => {
    setPlayer(player);
  }, [player, setPlayer]);
  useLayoutEffect(() => () => setPlayer(null), [setPlayer]);
  return (
    // oxlint-disable-next-line jsx-a11y/media-has-caption -- The library stores only original audio.
    <audio
      ref={player.audioRef}
      crossOrigin="anonymous"
      preload="none"
      onLoadedMetadata={player.onMetadata}
      onTimeUpdate={player.onTimeUpdate}
      onEnded={player.onEnded}
      onError={player.onError}
      onPause={player.onPause}
      onWaiting={player.onWaiting}
      onPlaying={player.onPlaying}
    />
  );
}
