import { isValidSession } from "#/services/auth/session.service";
import { queryDirectory } from "#terminal/services/directory.service";

import Tree from "./page.client";

export default async function Page() {
  const [directory, authenticated] = await Promise.all([
    queryDirectory(),
    isValidSession(),
  ]);
  return <Tree {...directory} authenticated={authenticated} />;
}
