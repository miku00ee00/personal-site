"use client";

import { useAtomValue } from "jotai";

import { paths } from "#lib/shared/terminal/location.helper";
import { useDraftFile } from "#terminal/components/guestbook/guestbook.hook";
import { usePublication } from "#terminal/components/guestbook/publication.hook";
import { Header } from "#terminal/components/header/header.component";
import { deskAtom } from "#terminal/components/navigation/navigation.atom";
import {
  useProgramLocation,
  useTerminalNavigation,
} from "#terminal/components/navigation/navigation.hook";
import { usePreferences } from "#terminal/components/workspace/preferences.hook";
import {
  environmentText,
  publicEnvironment,
} from "#terminal/helpers/environment.helper";
import { filesFor, type Directory } from "#terminal/helpers/files.helper";
import { useCounters } from "#terminal/hooks/counters.hook";
import { useMusic } from "#terminal/hooks/music.hook";

import { CommandLine } from "./_components/command-line.component";

const Bash = ({
  admin,
  directory,
  site,
}: Readonly<{
  admin: boolean;
  directory: Directory;
  site: { author: string; title: string; readme: string };
}>) => {
  const { cwd } = useProgramLocation("bash");
  const terminal = useTerminalNavigation();
  const preferences = usePreferences(Boolean(useAtomValue(deskAtom)));
  const draft = useDraftFile();
  const { counters, addLike } = useCounters(directory.stats);
  const files = filesFor(directory, counters);
  const env = publicEnvironment(site.author, admin, site.title);
  const text = {
    [paths.readme]: site.readme,
    [paths.env]: environmentText(env),
    [paths.preferences]: preferences.file.body,
    [paths.newNote]: draft.body,
  };
  const { music } = useMusic();
  const { publish, dialog } = usePublication();
  return (
    <>
      <Header admin={admin} home title="bash" />
      <CommandLine
        context={{
          admin,
          files,
          text,
          env,
          cwd,
        }}
        actions={{
          lamp: preferences.switchLamp,
          cd: terminal.bash,
          music,
          open: (program, file) => terminal[program](file),
          login: terminal.auth,
          publish,
          like: addLike,
          back: () => terminal.tree(),
          reboot: terminal.reboot,
        }}
      />
      {dialog}
    </>
  );
};

export default Bash;
