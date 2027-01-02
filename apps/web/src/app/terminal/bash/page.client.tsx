"use client";

import { useRequiredContext } from "#hooks/required-context.hook";
import { REPOSITORY_URL } from "#modules/routes/routes.const";
import { paths, resolveFile } from "#modules/routes/terminal/location.helper";
import { cat } from "#terminal/actions/file.actions";
import { AuthContext } from "#terminal/components/auth-context.const";
import { Header } from "#terminal/components/header/header.component";
import { useProgramLocation } from "#terminal/components/navigation/navigation.hook";
import { usePreferenceText } from "#terminal/components/workspace/preferences.hook";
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

import { CommandLine } from "./_components/command-line.component";
import type { FileSystem } from "./_components/filesystem.helper";

const Bash = ({
  fs,
  stats,
  site,
}: Readonly<{
  fs: FileSystem;
  stats: Statistics;
  site: { author: string; title: string; readme: string };
}>) => {
  const authenticated = useRequiredContext(AuthContext);
  const { cwd } = useProgramLocation("bash");
  const preferences = usePreferenceText();
  const { likes, visits } = useCounters(stats);
  const env = publicEnvironment(site.author, authenticated, site.title);
  const text = {
    [paths.readme]: site.readme,
    [paths.repository]: REPOSITORY_URL,
    [paths.help]: helpText,
    [paths.likes]: likesText(likes),
    [paths.views]: visitsText(visits),
    [paths.env]: environmentText(env),
    [paths.preferences]: preferences,
  };
  return (
    <>
      <Header home title="bash" />
      <CommandLine
        context={{
          authenticated,
          fs,
          env,
          cwd,
          readFile: (key) => {
            const resource = resolveFile(key);
            return resource?.type === "local" || resource?.type === "virtual"
              ? text[resource.path]
              : cat(key);
          },
        }}
      />
    </>
  );
};

export default Bash;
