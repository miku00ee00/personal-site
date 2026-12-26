"use client";

import { useRouter } from "next/navigation";

import { paths } from "#modules/routes/terminal/location.helper";
import { usePublication } from "#terminal/components/guestbook/publication.hook";
import { Header } from "#terminal/components/header/header.component";
import { useTerminalNavigation } from "#terminal/components/navigation/navigation.hook";
import { LocalContent } from "#terminal/components/workspace/local-file.component";
import type { FileContent, TextFile } from "#terminal/helpers/files.helper";

import { Editor } from "../_components/editor.component";

const Vim = ({
  authenticated,
  file,
}: Readonly<{ authenticated: boolean; file?: FileContent }>) => {
  const { bfcacheId } = useRouter();
  const terminal = useTerminalNavigation();
  const path = file?.key ?? "";
  const exit = () => terminal.close(path);
  const { publish, dialog } = usePublication(exit);
  const editor = (source?: TextFile) => (
    <Editor
      key={bfcacheId}
      file={source}
      exit={exit}
      action={
        path === paths.newNote ? { label: "Publish", run: publish } : undefined
      }
    />
  );
  return (
    <>
      <Header
        authenticated={authenticated}
        title={path ? `vim ${path}` : "vim"}
      />
      {file?.kind === "local" ? (
        <LocalContent file={file}>{editor}</LocalContent>
      ) : (
        editor(file)
      )}
      {dialog}
    </>
  );
};

export default Vim;
