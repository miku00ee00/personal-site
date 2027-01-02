"use client";
import * as stylex from "@stylexjs/stylex";
import { Copy, Download, FolderPlus, Trash2, Upload } from "lucide-react";
import { createContext, useRef, type ReactNode } from "react";
import { toast } from "sonner";

import { downloadFile } from "#dashboard/browser/file-transfer.browser";
import type { StoredFile } from "#dashboard/helpers/file.schema";
import { useRequiredContext } from "#hooks/required-context.hook";
import { copyText } from "#modules/browser";
import { Button } from "#site/components/ui/button.component";
import { IconButton } from "#site/components/ui/icon-button.component";
import { Input } from "#site/components/ui/input.component";

import { useFiles } from "./_components/files.hook";
import { styles } from "./_components/files.style";

const FilesContext = createContext<ReturnType<typeof useFiles> | null>(null);
FilesContext.displayName = "FilesContext";

export const FilesProvider = ({
  folder,
  children,
}: Readonly<{ folder: string; children: ReactNode }>) => {
  const files = useFiles(folder);
  return <FilesContext value={files}>{children}</FilesContext>;
};

export const FileToolbar = () => {
  const files = useRequiredContext(FilesContext);
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button
        variant="secondary"
        disabled={files.pending}
        onClick={() => files.setCreating(!files.creating)}
      >
        <FolderPlus size={17} aria-hidden />
        New folder
      </Button>
      <input
        hidden
        multiple
        type="file"
        ref={input}
        aria-label="Choose files"
        onChange={(event) => {
          files.upload(Array.from(event.currentTarget.files ?? []));
          event.currentTarget.value = "";
        }}
      />
      <Button disabled={files.pending} onClick={() => input.current?.click()}>
        <Upload size={17} aria-hidden />
        Upload files
      </Button>
    </>
  );
};

export const FolderForm = () => {
  const files = useRequiredContext(FilesContext);
  const folderInput = useRef<HTMLInputElement>(null);
  if (!files.creating) return null;
  return (
    <form
      {...stylex.props(styles.newFolder)}
      onSubmit={(event) => {
        event.preventDefault();
        files.create(folderInput.current?.value ?? "");
      }}
    >
      <Input
        ref={folderInput}
        aria-label="Folder name"
        placeholder="Folder name"
        controlSize="sm"
      />
      <Button size="sm" type="submit" disabled={files.pending}>
        Create
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => files.setCreating(false)}
      >
        Cancel
      </Button>
    </form>
  );
};

export const FileActions = (
  file: Pick<StoredFile, "name" | "path" | "url">,
) => {
  const { removing, pending, remove } = useRequiredContext(FilesContext);
  if (removing === file.path) return <span data-deleting hidden />;
  return (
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
        onClick={() => remove(file)}
        xstyle={[styles.icon, styles.danger]}
      >
        <Trash2 size={16} />
      </IconButton>
    </div>
  );
};
