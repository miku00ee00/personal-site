"use client";
import * as stylex from "@stylexjs/stylex";
import {
  ChevronRight,
  Folder,
  FolderPlus,
  HardDrive,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { Fragment, useRef, useState } from "react";

import { PageShell } from "#dashboard/components/page-shell.component";
import type { FileListing } from "#dashboard/helpers/file.schema";
import { ROUTES } from "#modules/routes/routes.const";
import { Button } from "#site/components/ui/button.component";
import { Input } from "#site/components/ui/input.component";

import { FileCard } from "./_components/file-card.component";
import { useFiles } from "./_components/files.hook";
import { styles } from "./_components/files.style";

const locationFor = (folder: string, cursor?: string) => ({
  pathname: ROUTES.DASHBOARD.FILES,
  query: { ...(folder && { folder }), ...(cursor && { cursor }) },
});

const Files = ({
  folder,
  folders,
  items,
  next,
  firstPage,
}: FileListing & { firstPage: boolean }) => {
  const files = useFiles(folder, items);
  const folderInput = useRef<HTMLInputElement>(null);
  const [creating, setCreating] = useState(false);
  const parts = folder ? folder.split("/") : [];
  return (
    <PageShell
      title="Files"
      actions={
        <>
          <Button
            variant="secondary"
            disabled={files.pending}
            onClick={() => setCreating(!creating)}
          >
            <FolderPlus size={17} aria-hidden />
            New folder
          </Button>
          <input
            hidden
            multiple
            type="file"
            ref={files.input}
            aria-label="Choose files"
            onChange={(event) => {
              files.upload(Array.from(event.currentTarget.files ?? []));
              event.currentTarget.value = "";
            }}
          />
          <Button
            disabled={files.pending}
            onClick={() => files.input.current?.click()}
          >
            <Upload size={17} aria-hidden />
            Upload files
          </Button>
        </>
      }
    >
      <div {...stylex.props(styles.list)}>
        <nav aria-label="Folder path" {...stylex.props(styles.path)}>
          <Link
            href={ROUTES.DASHBOARD.FILES}
            aria-current={!folder ? "page" : undefined}
            {...stylex.props(styles.crumb)}
          >
            <HardDrive size={17} aria-hidden />
            Bucket
          </Link>
          {parts.map((part, index) => {
            const path = parts.slice(0, index + 1).join("/");
            return (
              <Fragment key={path}>
                <ChevronRight size={14} aria-hidden />
                <Link
                  href={locationFor(path)}
                  aria-current={path === folder ? "page" : undefined}
                  {...stylex.props(styles.crumb)}
                >
                  {part}
                </Link>
              </Fragment>
            );
          })}
        </nav>
        {creating && (
          <form
            {...stylex.props(styles.newFolder)}
            onSubmit={(event) => {
              event.preventDefault();
              files.create(folderInput.current?.value ?? "", () =>
                setCreating(false),
              );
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
              onClick={() => setCreating(false)}
            >
              Cancel
            </Button>
          </form>
        )}
        {folders.length > 0 && (
          <div {...stylex.props(styles.grid)}>
            {folders.map((path) => (
              <Link
                key={path}
                href={locationFor(path)}
                {...stylex.props(styles.folder)}
                title={path}
              >
                <Folder
                  size={21}
                  aria-hidden
                  {...stylex.props(styles.folderIcon)}
                />
                <span {...stylex.props(styles.name)}>
                  {path.split("/").at(-1)}
                </span>
              </Link>
            ))}
          </div>
        )}
        {files.visible.length > 0 && (
          <div {...stylex.props(styles.grid)}>
            {files.visible.map((file) => (
              <FileCard
                key={file.path}
                file={file}
                pending={files.pending}
                onRemove={() => files.remove(file)}
              />
            ))}
          </div>
        )}
        {!files.visible.length && !folders.length && !next && (
          <p {...stylex.props(styles.muted)}>
            {firstPage ? "This folder is empty." : "No more files."}
          </p>
        )}
        {(!firstPage || next) && (
          <nav aria-label="File pages" {...stylex.props(styles.pagination)}>
            {!firstPage && <Link href={locationFor(folder)}>First page</Link>}
            {next && <Link href={locationFor(folder, next)}>Next</Link>}
          </nav>
        )}
      </div>
    </PageShell>
  );
};
export default Files;
