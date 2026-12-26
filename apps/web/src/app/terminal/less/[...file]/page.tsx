import * as stylex from "@stylexjs/stylex";

import { isValidSession } from "#/services/auth/session.service";
import { ROUTES } from "#modules/routes/routes.const";
import { common } from "#terminal/design/common.style";
import { noteName } from "#terminal/helpers/filesystem.helper";
import { readFile } from "#terminal/services/file.service";

import { InlineImage } from "../_components/inline-image.component";
import { Markdown } from "../_components/markdown.component";
import Less from "./page.client";

type Props = Readonly<{ params: Promise<{ file: string[] }> }>;

export default async function Page({ params }: Props) {
  const [{ file: segments }, authenticated] = await Promise.all([
    params,
    isValidSession(),
  ]);
  const path = segments.join("/");
  const file = await readFile(path, authenticated);
  switch (file.kind) {
    case "markdown":
      return (
        <Less path={path} authenticated={authenticated} name={file.title}>
          <Markdown blocks={file.blocks} />
        </Less>
      );
    case "note": {
      const { note } = file;
      const { name, githubUsername, date } = note;
      return (
        <Less
          path={path}
          authenticated={authenticated}
          name={noteName(note)}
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
        <Less path={path} authenticated={authenticated} name={file.name}>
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
      return (
        <Less
          path={path}
          authenticated={authenticated}
          name={file.name}
          file={file}
        />
      );
  }
}
