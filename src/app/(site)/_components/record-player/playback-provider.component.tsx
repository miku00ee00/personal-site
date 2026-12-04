"use client";
/* oxlint-disable jsx-a11y/media-has-caption -- Imported recordings may not have captions; preserve supplied caption tracks without inventing transcripts. */
import { createContext, type ReactNode } from "react";

import type { AudioTrack } from "#lib/shared/audio/audio.schema";

import { useRecordPlayer } from "./use-record-player.hook";

export const PlaybackContext = createContext<ReturnType<
  typeof useRecordPlayer
> | null>(null);
type Props = Readonly<{ tracks: readonly AudioTrack[]; children: ReactNode }>;
export function PlaybackProvider({ tracks, children }: Props) {
  if (!tracks.length)
    return <PlaybackContext value={null}>{children}</PlaybackContext>;
  return <ActivePlayback tracks={tracks}>{children}</ActivePlayback>;
}
function ActivePlayback({ tracks, children }: Props) {
  const player = useRecordPlayer(tracks);
  return (
    <PlaybackContext value={player}>
      <audio
        ref={player.audioRef}
        preload="metadata"
        onLoadedMetadata={player.onMetadata}
        onTimeUpdate={player.onTimeUpdate}
        onEnded={player.onEnded}
        onError={player.onError}
        onPause={player.onPause}
        onWaiting={player.onWaiting}
        onPlaying={player.onPlaying}
      >
        {player.track.descriptionSrc && (
          <track
            key={player.track.id}
            kind="captions"
            src={player.track.descriptionSrc}
            srcLang="en"
            label="Music description"
            default
          />
        )}
      </audio>
      {children}
    </PlaybackContext>
  );
}
