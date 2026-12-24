import { bundledLanguagesInfo } from "shiki/langs";

// Keep the full grammar loaders out of the editor's client bundle.
const languages = bundledLanguagesInfo.map(({ id, name, aliases = [] }) => ({
  id,
  name,
  aliases,
}));

await Bun.write(
  "src/app/(site)/dashboard/_components/content/editor/code-languages.generated.json",
  JSON.stringify(languages),
);
