"use client";

import { useRouter } from "next/navigation";

import { useTerminalNavigation } from "#terminal/components/navigation/navigation.hook";
import { usePreferences } from "#terminal/components/workspace/preferences.hook";
import type { FileContent } from "#terminal/helpers/files.helper";

import { Editor } from "../_components/editor.component";

const Vim = ({
  authenticated,
  file,
}: Readonly<{ authenticated: boolean; file?: FileContent }>) => {
  const { bfcacheId } = useRouter();
  const terminal = useTerminalNavigation();
  const preferences = usePreferences();
  return (
    <Editor
      key={bfcacheId}
      authenticated={authenticated}
      file={file?.kind === "local" ? preferences : file}
      exit={() => terminal.close(file?.key)}
    />
  );
};

export default Vim;
