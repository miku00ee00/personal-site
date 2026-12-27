import { writeFile } from "node:fs/promises";

import { bundledLanguagesInfo } from "shiki/langs";

// Keep the full grammar loaders out of the editor's client bundle.
const languages = bundledLanguagesInfo.map(({ id, name, aliases = [] }) => ({
  id,
  name,
  aliases,
}));

await writeFile(
  new URL(
    "../apps/web/src/app/(site)/dashboard/_components/content/editor/block-editor/code-languages.generated.json",
    import.meta.url,
  ),
  JSON.stringify(languages),
);
