import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";
import { ChevronRight, Folder, HardDrive } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";
import { z } from "zod";

import { PageShell } from "#dashboard/components/page-shell.component";
import { displayFileName, folderPrefix } from "#dashboard/helpers/file.helper";
import { filePathSchema, folderSchema } from "#dashboard/helpers/file.schema";
import { runApp, S3 } from "#modules/app.layer";
import { ROUTES } from "#modules/routes/routes.const";

import { FileCard } from "./_components/file-card.component";
import { styles } from "./_components/files.style";
import { FileToolbar, FolderForm, FilesProvider } from "./page.client";

const locationFor = (folder: string, cursor?: string) => ({
  pathname: ROUTES.DASHBOARD.FILES,
  query: { ...(folder && { folder }), ...(cursor && { cursor }) },
});

export const metadata = { title: "Files" };

type Props = {
  searchParams: Promise<{
    folder?: string | string[];
    cursor?: string | string[];
  }>;
};

export default async function Page({ searchParams }: Props) {
  const { folder, folders, items, next, firstPage } = await Effect.gen(
    function* () {
      const params = yield* Effect.promise(() => searchParams);
      const folder = folderSchema.catch("").parse(params.folder);
      const token = z.string().min(1).max(4096).safeParse(params.cursor).data;
      const prefix = folderPrefix(folder);
      const s3 = yield* S3;
      const {
        CommonPrefixes = [],
        Contents = [],
        NextContinuationToken: next,
      } = yield* s3.listObjects(prefix, token);

      const folders = CommonPrefixes.flatMap(({ Prefix }) => {
        if (!Prefix?.startsWith(prefix)) return [];
        const path = Prefix.slice(0, -1);
        return filePathSchema.safeParse(path).success ? [path] : [];
      });
      const items = Contents.flatMap(({ Key, Size, LastModified }) => {
        if (
          !Key?.startsWith(prefix) ||
          !LastModified ||
          !filePathSchema.safeParse(Key).success
        )
          return [];
        return [
          {
            path: Key,
            url: s3.getPublicUrl(Key),
            name: displayFileName(Key.slice(prefix.length)),
            size: Size ?? 0,
            lastModified: LastModified.toISOString(),
          },
        ];
      });

      return { folder, folders, items, next, firstPage: !token };
    },
  ).pipe(runApp);
  const parts = folder ? folder.split("/") : [];
  return (
    <FilesProvider key={folder} folder={folder}>
      <PageShell title="Files" actions={<FileToolbar />}>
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
          <FolderForm />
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
          {items.length > 0 && (
            <div {...stylex.props(styles.grid)}>
              {items.map((file) => (
                <FileCard key={file.path} file={file} />
              ))}
            </div>
          )}
          {!items.length && !folders.length && !next && (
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
    </FilesProvider>
  );
}
