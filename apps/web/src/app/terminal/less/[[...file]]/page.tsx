import * as stylex from "@stylexjs/stylex";

import { hasAdminSession } from "#lib/server/auth/session.service";
import { ROUTES } from "#lib/shared/routes/routes.const";
import { common } from "#terminal/design/common.style";
import {
  filePath,
  type FilePageProps,
} from "#terminal/helpers/bookmark.helper";
import { noteFile } from "#terminal/helpers/files.helper";
import { readFile } from "#terminal/services/file.service";

import { InlineImage } from "../_components/inline-image.component";
import { Markdown } from "../_components/markdown.component";
import Less from "./page.client";

export default async function Page(props: FilePageProps) {
  const [path, admin] = await Promise.all([
    filePath("less", props),
    hasAdminSession(),
  ]);
  const file = await readFile(path, admin);
  switch (file.kind) {
    case "markdown":
      return (
        <Less path={path} admin={admin} name={file.title}>
          <Markdown blocks={file.blocks} />
        </Less>
      );
    case "note": {
      const { note } = file;
      const { name, githubUsername, date } = note;
      return (
        <Less
          path={path}
          admin={admin}
          name={noteFile(note).name}
          byline={{ name, githubUsername, date }}
        >
          {note.email && <p {...stylex.props(common.dim)}>{note.email}</p>}
          {githubUsername && (
            <p {...stylex.props(common.dim)}>@{githubUsername}</p>
          )}
          <p>{note.message}</p>
        </Less>
      );
    }
    case "text":
      return (
        <Less path={path} admin={admin} name={file.name}>
          {"author" in file && (
            <h3 {...stylex.props(common.heading)}>
              # Hello, I’m {file.author}.
            </h3>
          )}
          {`/${path}` === ROUTES.FAVICON && (
            <InlineImage
              url={`data:image/svg+xml,${encodeURIComponent(file.body)}`}
              alt={file.name}
              fallback={file.name}
            />
          )}
          <p>{file.body}</p>
        </Less>
      );
    case "local":
      return <Less path={path} admin={admin} name={file.name} file={file} />;
  }
}
