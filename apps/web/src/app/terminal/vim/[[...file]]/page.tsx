import { readFile } from "#app/terminal/_queries";
import { runApp } from "#modules/app.layer";
import { textFile } from "#terminal/helpers/files.helper";
import { terminalText } from "#terminal/services/document.service";

import Vim from "./page.client";

type Props = Readonly<{ params: Promise<{ file?: string[] }> }>;

export default async function Page({ params }: Props) {
  const { file: segments } = await params;
  const path = segments?.join("/") ?? "";
  const file = path ? await readFile(path).pipe(runApp) : undefined;
  const source =
    file?.kind === "markdown"
      ? textFile(path, terminalText(file.blocks))
      : file;
  return <Vim file={source} />;
}
