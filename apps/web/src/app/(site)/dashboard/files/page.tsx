import { z } from "zod";

import { requireAuth } from "#/services/auth/session.service";
import { displayFileName, folderPrefix } from "#dashboard/helpers/file.helper";
import { filePathSchema, folderSchema } from "#dashboard/helpers/file.schema";
import { getPublicUrl, listObjects } from "#s3/s3.service";

import Files from "./page.client";

export const metadata = { title: "Files" };

type Props = {
  searchParams: Promise<{
    folder?: string | string[];
    cursor?: string | string[];
  }>;
};

export default async function Page({ searchParams }: Props) {
  await requireAuth("redirect");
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
    <Files
      key={folder}
      folder={folder}
      folders={folders}
      items={items}
      next={next}
      firstPage={!token}
    />
  );
}
