import * as stylex from "@stylexjs/stylex";
import { Link, Plus, Upload } from "lucide-react";
import { use, useRef, useState } from "react";

import { useRequiredContext } from "#hooks/required-context.hook";
import { formatPlaybackTime } from "#modules/audio/playback.helper";
import { Button } from "#site/components/ui/button.component";

import { editorStyles as styles } from "../homepage-editor.style";
import { PaperField } from "../paper-field.component";
import type { useAudioLibrary } from "./audio-library.hook";
import { PlaylistContext } from "./playlist-context.const";
import { RecordPreview } from "./preview.component";

type Props = Readonly<{
  library: ReturnType<typeof useAudioLibrary>;
}>;
export function RecordEditor({ library }: Props) {
  const assets = use(useRequiredContext(PlaylistContext));
  const [url, setUrl] = useState("");
  const [selected, setSelected] = useState("");
  const current = assets.find((track) => track.id === selected) ?? assets.at(0);
  const upload = useRef<HTMLInputElement>(null);
  return (
    <>
      <p {...stylex.props(styles.muted)}>
        Original files become public after import, including embedded tags and
        artwork.
      </p>
      {current ? (
        <section aria-label="Recordings" {...stylex.props(styles.passages)}>
          <div {...stylex.props(styles.passageDirectory)}>
            <h3 {...stylex.props(styles.sectionTitle)}>
              Recordings ({assets.length})
            </h3>
            <ul {...stylex.props(styles.passageList)}>
              {assets.map((track, index) => (
                <li
                  key={track.id}
                  {...stylex.props(
                    styles.passageRow,
                    current.id === track.id && styles.selectedPassage,
                  )}
                >
                  <button
                    type="button"
                    aria-pressed={current.id === track.id}
                    onClick={() => setSelected(track.id)}
                    {...stylex.props(styles.passageButton)}
                  >
                    <span {...stylex.props(styles.passageNumber)}>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span {...stylex.props(styles.recordSummary)}>
                      <span {...stylex.props(styles.passageSummary)}>
                        {track.title}
                      </span>
                      <span {...stylex.props(styles.muted)}>
                        {track.artist} · {formatPlaybackTime(track.duration)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div {...stylex.props(styles.group)}>
            <RecordPreview key={current.id} asset={current} />
          </div>
        </section>
      ) : (
        <p {...stylex.props(styles.empty)}>No recordings yet.</p>
      )}
      <details {...stylex.props(styles.importSection)}>
        <summary {...stylex.props(styles.importSummary)}>
          <Plus size={16} aria-hidden />
          Add recordings
        </summary>
        <div {...stylex.props(styles.importBody)}>
          <div {...stylex.props(styles.row)}>
            <input
              ref={upload}
              type="file"
              hidden
              accept=".mp3,.m4a,.wav,.flac"
              aria-label="Upload audio"
              disabled={library.busy}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) library.addRecording(file);
                event.target.value = "";
              }}
            />
            <Button
              disabled={library.busy}
              onClick={() => upload.current?.click()}
            >
              <Upload size={16} aria-hidden />
              Upload audio
            </Button>
            <span {...stylex.props(styles.muted)}>
              MP3, M4A (AAC), WAV (PCM), FLAC · 50 MiB · 15 min
            </span>
          </div>
          <div {...stylex.props(styles.importLink)}>
            <PaperField
              label="Direct audio URL"
              type="url"
              value={url}
              onValueChange={setUrl}
              disabled={library.busy}
            />
            <Button
              aria-label="Import URL"
              title="Import URL"
              disabled={!url || library.busy}
              onClick={() => library.addRecording(url)}
            >
              <Link size={18} />
            </Button>
          </div>
        </div>
      </details>
    </>
  );
}
