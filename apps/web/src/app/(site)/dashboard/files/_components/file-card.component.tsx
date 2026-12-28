import * as stylex from "@stylexjs/stylex";
import { Copy, Download, FileText, Music, Trash2, Video } from "lucide-react";
import { toast } from "sonner";

import { downloadFile } from "#dashboard/browser/file-transfer.browser";
import { fileKind, formatSize } from "#dashboard/helpers/file.helper";
import type { StoredFile } from "#dashboard/helpers/file.schema";
import { copyText } from "#modules/browser";
import { IconButton } from "#site/components/ui/icon-button.component";
import { Image } from "#site/components/ui/image/image.component";
import { formatTime } from "#site/helpers/time/date.helper";

import { styles } from "./files.style";
export function FileCard({
  file,
  pending,
  onRemove,
}: Readonly<{ file: StoredFile; pending: boolean; onRemove: () => void }>) {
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
        <div {...stylex.props(styles.actions)}>
          <IconButton
            size="sm"
            aria-label={`Copy link to ${file.name}`}
            title="Copy link"
            xstyle={styles.icon}
            onClick={async () => {
              try {
                await copyText(file.url);
                toast.success("Link copied.");
              } catch {
                toast.error("Could not copy link.");
              }
            }}
          >
            <Copy size={16} />
          </IconButton>
          <IconButton
            size="sm"
            aria-label={`Download ${file.name}`}
            title="Download"
            xstyle={styles.icon}
            onClick={async () => {
              try {
                await downloadFile(file);
              } catch {
                toast.error("Could not download file.");
              }
            }}
          >
            <Download size={16} />
          </IconButton>
          <IconButton
            size="sm"
            aria-label={`Delete ${file.name}`}
            title="Delete"
            disabled={pending}
            onClick={onRemove}
            xstyle={[styles.icon, styles.danger]}
          >
            <Trash2 size={16} />
          </IconButton>
        </div>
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
