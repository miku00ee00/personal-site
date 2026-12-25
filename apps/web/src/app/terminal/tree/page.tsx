import { hasAdminSession } from "#lib/server/auth/session.service";
import type { Directory } from "#terminal/helpers/files.helper";
import { queryDirectory } from "#terminal/services/directory.service";

import Tree from "./page.client";

const CacheTree = async (
  props: Readonly<{ admin: boolean; directory: Directory }>,
) => {
  "use cache";
  return <Tree {...props} />;
};

export default async function Page() {
  const [directory, admin] = await Promise.all([
    queryDirectory(),
    hasAdminSession(),
  ]);
  return <CacheTree directory={directory} admin={admin} />;
}
