"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { Header } from "#terminal/components/header/header.component";
import { useTerminalNavigation } from "#terminal/components/navigation/navigation.hook";
import { usePreferenceText } from "#terminal/components/workspace/preferences.hook";

import { Reader } from "../_components/reader.component";

type Props = Readonly<{
  path: string;
  name: string;
  authenticated: boolean;
  children: ReactNode;
}>;

export const Preferences = () => <p>{usePreferenceText()}</p>;

const Less = ({ path, name, authenticated, children }: Props) => {
  const { bfcacheId } = useRouter();
  const terminal = useTerminalNavigation();
  return (
    <>
      <Header authenticated={authenticated} title={`less ${name}`} />
      <Reader key={bfcacheId} close={() => terminal.close(path)}>
        {children}
      </Reader>
    </>
  );
};

export default Less;
