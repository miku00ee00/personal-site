import { getDirectory } from "#app/terminal/_queries";

import Tree from "./page.client";

export default async function Page() {
  const directory = await getDirectory();
  return <Tree {...directory} />;
}
