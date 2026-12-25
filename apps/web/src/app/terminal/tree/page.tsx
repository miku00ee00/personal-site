import { hasAdminSession } from "#lib/server/auth/session.service";
import { queryDirectory } from "#terminal/services/directory.service";

import Tree from "./page.client";

export default async function Page() {
  const [directory, admin] = await Promise.all([
    queryDirectory(),
    hasAdminSession(),
  ]);
  return <Tree directory={directory} admin={admin} />;
}
