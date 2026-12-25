import { hasAdminSession } from "#lib/server/auth/session.service";
import { queryDirectory } from "#terminal/services/directory.service";
import { queryShellSettings } from "#terminal/services/file.service";

import { fileSystem } from "./_components/commands.helper";
import Bash from "./page.client";

const queryShellDirectory = async () => {
  "use cache";
  const { files, stats } = await queryDirectory();
  return { fs: fileSystem(files), stats };
};

export default async function Page() {
  const [directory, admin, site] = await Promise.all([
    queryShellDirectory(),
    hasAdminSession(),
    queryShellSettings(),
  ]);
  return <Bash {...directory} admin={admin} site={site} />;
}
