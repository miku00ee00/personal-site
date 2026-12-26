import { isValidSession } from "#/services/auth/session.service";
import { textFile } from "#terminal/helpers/files.helper";
import { terminalText } from "#terminal/services/document.service";
import { readFile } from "#terminal/services/file.service";

import Vim from "./page.client";

type Props = Readonly<{ params: Promise<{ file?: string[] }> }>;

export default async function Page({ params }: Props) {
  const [{ file: segments }, authenticated] = await Promise.all([
    params,
    isValidSession(),
  ]);
  const path = segments?.join("/") ?? "";
  const file = path ? await readFile(path, authenticated) : undefined;
  const source =
    file?.kind === "markdown" || file?.kind === "note"
      ? textFile(path, terminalText(file))
      : file;
  return <Vim authenticated={authenticated} file={source} />;
}
