import * as stylex from "@stylexjs/stylex";
import * as Effect from "effect/Effect";

import { isAuthed } from "#/services/auth/session.service";
import { readFile } from "#app/terminal/_queries";
import { runApp } from "#modules/app.layer";
import { ROUTES } from "#modules/routes/routes.const";
import { common } from "#terminal/design/common.style";

import { InlineImage } from "../_components/inline-image.component";
import { Markdown } from "../_components/markdown.component";
import Less, { Preferences } from "./page.client";

type Props = Readonly<{ params: Promise<{ file: string[] }> }>;

export default async function Page({ params }: Props) {
  const { path, file, authenticated } = await Effect.gen(function* () {
    const [{ file: segments }, authenticated] = yield* Effect.all(
      [Effect.promise(() => params), isAuthed],
      { concurrency: 2 },
    );
    const path = segments.join("/");
    const file = yield* readFile(path, authenticated);
    return { path, file, authenticated };
  }).pipe(runApp);
  switch (file.kind) {
    case "markdown":
      return (
        <Less path={path} authenticated={authenticated} name={file.title}>
          <Markdown blocks={file.blocks} />
        </Less>
      );
    case "text":
      return (
        <Less path={path} authenticated={authenticated} name={file.name}>
          {"author" in file && (
            <h3 {...stylex.props(common.heading)}>
              # Hello, I’m {file.author}.
            </h3>
          )}
          {`/${path}` === ROUTES.FAVICON && (
            <InlineImage
              url={`data:image/svg+xml,${encodeURIComponent(file.body)}`}
              width={150}
              height={150}
              alt={file.name}
              fallback={file.name}
            />
          )}
          <p>{file.body}</p>
        </Less>
      );
    case "local":
      return (
        <Less path={path} authenticated={authenticated} name={file.name}>
          <Preferences />
        </Less>
      );
  }
}
