import * as Effect from "effect/Effect";
import { z } from "zod";

import { requireAuthOrRedirect } from "#/services/auth/session.service";
import { displayFileName, folderPrefix } from "#dashboard/helpers/file.helper";
import { filePathSchema, folderSchema } from "#dashboard/helpers/file.schema";
import { runApp, S3 } from "#modules/app.layer";

import Files from "./page.client";

export const metadata = { title: "Files" };

type Props = {
  searchParams: Promise<{
    folder?: string | string[];
    cursor?: string | string[];
  }>;
};

export default async function Page({ searchParams }: Props) {
  const files = await requireAuthOrRedirect.pipe(
    Effect.andThen(
      Effect.gen(function* () {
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
      }),
    ),
    runApp,
  );
  return <Files key={files.folder} {...files} />;
}
