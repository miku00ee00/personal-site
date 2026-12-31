import * as Effect from "effect/Effect";

import { isAuthed } from "#/services/auth/session.service";
import { readFile } from "#app/terminal/_queries";
import { runApp } from "#modules/app.layer";
import { textFile } from "#terminal/helpers/files.helper";
import { terminalText } from "#terminal/services/document.service";

import Vim from "./page.client";

type Props = Readonly<{ params: Promise<{ file?: string[] }> }>;

export default async function Page({ params }: Props) {
  const { path, file, authenticated } = await Effect.gen(function* () {
    const [{ file: segments }, authenticated] = yield* Effect.all(
      [Effect.promise(() => params), isAuthed],
      { concurrency: 2 },
    );
    const path = segments?.join("/") ?? "";
    const file = path ? yield* readFile(path, authenticated) : undefined;
    return { path, file, authenticated };
  }).pipe(runApp);
  const source =
    file?.kind === "markdown"
      ? textFile(path, terminalText(file.blocks))
      : file;
  return <Vim authenticated={authenticated} file={source} />;
}
