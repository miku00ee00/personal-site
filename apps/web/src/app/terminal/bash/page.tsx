import { hasAdminSession } from "#lib/server/auth/session.service";
import { queryDirectory } from "#terminal/services/directory.service";
import { queryShellSettings } from "#terminal/services/file.service";

import Bash from "./page.client";

export default async function Page() {
  const [directory, admin, site] = await Promise.all([
    queryDirectory(),
    hasAdminSession(),
    queryShellSettings(),
  ]);
  return <Bash directory={directory} admin={admin} site={site} />;
}
