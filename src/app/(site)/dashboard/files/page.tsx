import { Suspense } from "react";
import { z } from "zod";

import { requireAdminPage } from "#lib/server/auth/session.service";
import { getPublicUrl, listObjects } from "#lib/server/s3/s3.service";
import { displayFileName, folderPrefix } from "#lib/shared/files/file.helper";
import { filePathSchema, folderSchema } from "#lib/shared/files/file.schema";
import Loading from "#site/components/ui/loading.component";

import FileExplorer from "../_components/features/files/file-explorer.component";

type Props = {
  searchParams: Promise<{
    folder?: string | string[];
    cursor?: string | string[];
  }>;
};

const FilesData = async ({ searchParams }: Props) => {
  await requireAdminPage();
  const params = await searchParams;
  const folder = folderSchema.catch("").parse(params.folder);
  const token = z.string().min(1).max(4096).safeParse(params.cursor).data;
  const prefix = folderPrefix(folder);
  const {
    CommonPrefixes = [],
    Contents = [],
    NextContinuationToken: next,
  } = await listObjects(prefix, token);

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
        url: getPublicUrl(Key),
        name: displayFileName(Key.slice(prefix.length)),
        size: Size ?? 0,
        lastModified: LastModified.toISOString(),
      },
    ];
  });

  return (
    <FileExplorer
      key={folder}
      folder={folder}
      folders={folders}
      items={items}
      next={next}
      firstPage={!token}
    />
  );
};

export default function Page(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <FilesData {...props} />
    </Suspense>
  );
}
