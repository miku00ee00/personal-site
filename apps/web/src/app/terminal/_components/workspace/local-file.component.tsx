import { useAtomValue } from "jotai";
import type { ReactNode } from "react";

import { paths } from "#modules/routes/terminal/location.helper";
import { useDraftFile } from "#terminal/components/guestbook/guestbook.hook";
import { deskAtom } from "#terminal/components/navigation/navigation.atom";
import type { LocalFile, TextFile } from "#terminal/helpers/files.helper";

import { usePreferences } from "./preferences.hook";

type Props = Readonly<{ children: (file: TextFile) => ReactNode }>;

const Draft = ({ children }: Props) => {
  const draft = useDraftFile();
  return children(draft);
};

const Preferences = ({ children }: Props) => {
  const embedded = Boolean(useAtomValue(deskAtom));
  const { file } = usePreferences(embedded);
  return children(file);
};

export const LocalContent = ({ file, children }: Props & { file: LocalFile }) =>
  file.key === paths.newNote ? (
    <Draft>{children}</Draft>
  ) : (
    <Preferences>{children}</Preferences>
  );
