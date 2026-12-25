"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { Header } from "#terminal/components/header/header.component";
import { useTerminalNavigation } from "#terminal/components/navigation/navigation.hook";
import { LocalContent } from "#terminal/components/workspace/local-file.component";
import type { LocalFile, PublicFile } from "#terminal/helpers/files.helper";

import { Reader, type Byline } from "../_components/reader.component";

type Props = Readonly<{
  path: string;
  name: string;
  admin: boolean;
  byline?: Byline;
  file?: PublicFile | LocalFile;
  children?: ReactNode;
}>;

const Less = ({ path, name, admin, byline, file, children }: Props) => {
  const { bfcacheId } = useRouter();
  const terminal = useTerminalNavigation();
  return (
    <>
      <Header admin={admin} title={`less ${name}`} />
      <Reader
        key={bfcacheId}
        file={file?.kind === "public" ? file : undefined}
        close={() => terminal.close(path)}
        byline={byline}
      >
        {file?.kind === "local" ? (
          <LocalContent file={file}>
            {(local) => <p>{local.body}</p>}
          </LocalContent>
        ) : (
          children
        )}
      </Reader>
    </>
  );
};

export default Less;
