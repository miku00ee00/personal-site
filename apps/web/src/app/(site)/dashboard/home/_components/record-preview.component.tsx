/* oxlint-disable jsx-a11y/media-has-caption -- Imported audio has no supplied transcript; preserve supplied captions. */
import * as stylex from "@stylexjs/stylex";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import type { AudioTrack } from "#lib/shared/audio/audio.schema";
import { formatPlaybackTime } from "#lib/shared/audio/playback.helper";
import Button from "#site/components/ui/button.component";

import { editorStyles as styles } from "./homepage-editor.style";

export function RecordPreview({ asset }: Readonly<{ asset: AudioTrack }>) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const handlePlaybackError = () => {
    setPlaying(false);
    toast.error("Could not play this recording. Please try again.", {
      id: "record-preview-error",
    });
  };
  useEffect(() => {
    const node = audio.current;
    return () => node?.pause();
  }, []);
  return (
    <div {...stylex.props(styles.group)}>
      <audio
        ref={audio}
        crossOrigin="anonymous"
        src={asset.src}
        hidden
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={() => setPosition(audio.current?.currentTime ?? 0)}
        onError={handlePlaybackError}
      >
        {asset.descriptionSrc && (
          <track
            kind="captions"
            src={asset.descriptionSrc}
            srcLang="en"
            default
          />
        )}
      </audio>
      <div {...stylex.props(styles.previewPlayer)}>
        <Button
          aria-label={playing ? "Pause preview" : "Play preview"}
          onClick={async () => {
            const node = audio.current;
            if (!node) return;
            if (node.paused) {
              try {
                await node.play();
              } catch (error) {
                if (
                  error instanceof DOMException &&
                  error.name === "AbortError"
                )
                  return;
                handlePlaybackError();
              }
            } else node.pause();
          }}
        >
          {playing ? <Pause size={18} /> : <Play size={18} />}
        </Button>
        <input
          type="range"
          aria-label="Preview position"
          min={0}
          max={asset.duration}
          step={0.1}
          value={position}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (audio.current) audio.current.currentTime = next;
            setPosition(next);
          }}
          {...stylex.props(styles.seek)}
        />
        <span {...stylex.props(styles.previewTime)}>
          {formatPlaybackTime(position)} / {formatPlaybackTime(asset.duration)}
        </span>
      </div>
    </div>
  );
}
