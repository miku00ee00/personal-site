"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { Header } from "#terminal/components/header/header.component";
import { useTerminalNavigation } from "#terminal/components/navigation/navigation.hook";
import { LocalContent } from "#terminal/components/workspace/local-file.component";
import type { LocalFile } from "#terminal/helpers/files.helper";

import { Reader, type Byline } from "../_components/reader.component";

type Props = Readonly<{
  path: string;
  name: string;
  authenticated: boolean;
  byline?: Byline;
  file?: LocalFile;
  children?: ReactNode;
}>;

const Less = ({ path, name, authenticated, byline, file, children }: Props) => {
  const { bfcacheId } = useRouter();
  const terminal = useTerminalNavigation();
  return (
    <>
      <Header authenticated={authenticated} title={`less ${name}`} />
      <Reader
        key={bfcacheId}
        close={() => terminal.close(path)}
        byline={byline}
      >
        {file ? (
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
