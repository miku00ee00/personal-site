import { cacheTag } from "next/cache";
import type { WebSite, WithContext } from "schema-dts";

import { JsonLd } from "#components/json-ld.component";
import { CACHE_TAGS } from "#lib/server/cache/cache-tags.const";
import { readPublicDeskConfiguration } from "#lib/server/desk/desk-configuration.service";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";
import {
  pageAlternates,
  siteUrl,
} from "#lib/shared/routes/site-metadata.helper";

import { ReadingDesk } from "./_components/desk/reading-desk.component";

// PageTransition keeps the curtain up while the route resolves.
export const instant = false;

const queryHome = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.desk);
  const { items } = await readPublicDeskConfiguration();
  const intro = items.find((item) => item.type === "intro")?.config;
  const description =
    intro &&
    [intro.name, intro.role, intro.introduction].filter(Boolean).join(" — ");
  return {
    items,
    author: intro?.name.trim(),
    description: description || defaultDictionary.meta.publicDescription,
  };
};

export const generateMetadata = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.desk);
  const { description } = await queryHome();

  return { alternates: pageAlternates(ROUTES.HOME), description };
};

export default async function Page() {
  "use cache";
  cacheTag(CACHE_TAGS.desk);
  const { items, author, description } = await queryHome();

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: defaultDictionary.meta.siteTitle,
    url: siteUrl(ROUTES.HOME),
    description,
    author: author ? { "@type": "Person", name: author } : undefined,
  } satisfies WithContext<WebSite>;

  return (
    <>
      <JsonLd data={website} />
      <ReadingDesk items={items} />
    </>
  );
}
