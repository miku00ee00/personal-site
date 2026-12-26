"use client";

import { useAtomValue } from "jotai";

import { paths } from "#modules/routes/terminal/location.helper";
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
import {
  helpText,
  likesText,
  visitsText,
} from "#terminal/helpers/files.helper";
import type { Statistics } from "#terminal/helpers/filesystem.type";
import { useCounters } from "#terminal/hooks/counters.hook";
import { useMusic } from "#terminal/hooks/music.hook";

import { CommandLine } from "./_components/command-line.component";
import type { FileSystem } from "./_components/commands.helper";

const Bash = ({
  authenticated,
  fs,
  stats,
  site,
}: Readonly<{
  authenticated: boolean;
  fs: FileSystem;
  stats: Statistics;
  site: { author: string; title: string; readme: string };
}>) => {
  const { cwd } = useProgramLocation("bash");
  const terminal = useTerminalNavigation();
  const preferences = usePreferences(Boolean(useAtomValue(deskAtom)));
  const draft = useDraftFile();
  const { likes, visits, addLike } = useCounters(stats);
  const env = publicEnvironment(site.author, authenticated, site.title);
  const text = {
    [paths.readme]: site.readme,
    [paths.help]: helpText,
    [paths.likes]: likesText(likes),
    [paths.views]: visitsText(visits),
    [paths.env]: environmentText(env),
    [paths.preferences]: preferences.file.body,
    [paths.newNote]: draft.body,
  };
  const { music } = useMusic();
  const { publish, dialog } = usePublication();
  return (
    <>
      <Header authenticated={authenticated} home title="bash" />
      <CommandLine
        context={{
          authenticated,
          fs,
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
