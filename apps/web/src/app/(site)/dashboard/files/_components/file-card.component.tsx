import * as stylex from "@stylexjs/stylex";
import { FileText, Music, Video } from "lucide-react";

import { fileKind, formatSize } from "#dashboard/helpers/file.helper";
import type { StoredFile } from "#dashboard/helpers/file.schema";
import { Image } from "#site/components/ui/image/image.component";
import { formatTime } from "#site/helpers/time/date.helper";

import { FileActions } from "../page.client";
import { styles } from "./files.style";
export function FileCard({ file }: Readonly<{ file: StoredFile }>) {
  const kind = fileKind(file.name);
  const Icon = kind === "audio" ? Music : kind === "video" ? Video : FileText;
  return (
    <article data-file-card {...stylex.props(styles.card)}>
      <div {...stylex.props(styles.previewFrame)}>
        {kind === "image" ? (
          <Image
            src={file.url}
            alt={file.name}
            framed
            xstyle={styles.preview}
          />
        ) : (
          <a
            href={file.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`Preview ${file.name}`}
            {...stylex.props(styles.preview)}
          >
            <span {...stylex.props(styles.file)}>
              <Icon size={44} strokeWidth={1.3} />
              {file.name.split(".").pop()}
            </span>
          </a>
        )}
        <FileActions path={file.path} name={file.name} url={file.url} />
      </div>
      <div {...stylex.props(styles.details)}>
        <h3 title={file.name} {...stylex.props(styles.name)}>
          {file.name}
        </h3>
        <p {...stylex.props(styles.metadata)}>
          {formatSize(file.size)} · {formatTime(file.lastModified)}
        </p>
      </div>
    </article>
  );
}
