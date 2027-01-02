import { getDirectory } from "#app/terminal/_queries";

import { DirectoryContext } from "./_components/directory-context.const";
import Tree from "./page.client";

export default async function Page() {
  return (
    <DirectoryContext value={await getDirectory()}>
      <Tree />
    </DirectoryContext>
  );
}
