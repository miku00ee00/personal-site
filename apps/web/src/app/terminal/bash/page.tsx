import * as Effect from "effect/Effect";

import { isAuthed } from "#/services/auth/session.service";
import { getDirectory, queryShellSettings } from "#app/terminal/_queries";
import { runApp } from "#modules/app.layer";

import { fileSystem } from "./_components/filesystem.helper";
import Bash from "./page.client";

const queryShellDirectory = async () => {
  "use cache";
  const { files, stats } = await getDirectory();
  return { fs: fileSystem(files), stats };
};

export default async function Page() {
  const [directory, authenticated, site] = await Effect.all(
    [Effect.promise(() => queryShellDirectory()), isAuthed, queryShellSettings],
    { concurrency: "unbounded" },
  ).pipe(runApp);
  return <Bash {...directory} authenticated={authenticated} site={site} />;
}
