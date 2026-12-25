import { hasAdminSession } from "#lib/server/auth/session.service";
import {
  filePath,
  type FilePageProps,
} from "#terminal/helpers/bookmark.helper";
import { textFile } from "#terminal/helpers/files.helper";
import { terminalText } from "#terminal/services/document.service";
import { readFile } from "#terminal/services/file.service";

import Vim from "./page.client";

export default async function Page(props: FilePageProps) {
  const [path, admin] = await Promise.all([
    filePath("vim", props),
    hasAdminSession(),
  ]);
  const file = path ? await readFile(path, admin) : undefined;
  const source =
    file?.kind === "markdown" || file?.kind === "note"
      ? textFile(path, terminalText(file))
      : file;
  return <Vim admin={admin} file={source} />;
}
