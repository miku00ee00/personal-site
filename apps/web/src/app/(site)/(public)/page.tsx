import { readPublicDeskConfiguration } from "#lib/server/desk/desk-configuration.service";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";
import { pageAlternates } from "#lib/shared/routes/site-metadata.helper";

import { ReadingDesk } from "./_components/desk/reading-desk.component";

export async function generateMetadata() {
  const { items } = await readPublicDeskConfiguration();
  const intro = items.find((item) => item.type === "intro")?.config;
  const description =
    intro &&
    [intro.name, intro.role, intro.introduction].filter(Boolean).join(" — ");
  return {
    alternates: pageAlternates(ROUTES.HOME),
    description: description || defaultDictionary.meta.publicDescription,
  };
}

export default async function Page() {
  const configuration = await readPublicDeskConfiguration();
  return <ReadingDesk items={configuration.items} />;
}
