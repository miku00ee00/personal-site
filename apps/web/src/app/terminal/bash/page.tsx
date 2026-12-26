import { isValidSession } from "#/services/auth/session.service";
import { queryDirectory } from "#terminal/services/directory.service";
import { queryShellSettings } from "#terminal/services/file.service";

import { fileSystem } from "./_components/filesystem.helper";
import Bash from "./page.client";

const queryShellDirectory = async () => {
  "use cache";
  const { files, stats } = await queryDirectory();
  return { fs: fileSystem(files), stats };
};

export default async function Page() {
  const [directory, authenticated, site] = await Promise.all([
    queryShellDirectory(),
    isValidSession(),
    queryShellSettings(),
  ]);
  return <Bash {...directory} authenticated={authenticated} site={site} />;
}
