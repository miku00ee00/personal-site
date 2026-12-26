import { cacheTag } from "next/cache";
import type { WebSite, WithContext } from "schema-dts";

import { CACHE_TAGS } from "#modules/cache";
import { CONFIG_KEYS } from "#modules/config";
import { queryConfig } from "#modules/config/config.service";
import { ROUTES } from "#modules/routes/routes.const";
import { pageAlternates, siteUrl } from "#modules/routes/site-metadata.helper";

import { ReadingDesk } from "./_components/desk/reading-desk.component";
import { JsonLd } from "./_components/json-ld.component";

// PageTransition keeps the curtain up while the route resolves.
export const instant = false;

const siteTag = CACHE_TAGS.config(CONFIG_KEYS.SITE);
const queryHome = async () => {
  const site = await queryConfig(CONFIG_KEYS.SITE);
  const description =
    [site.name, site.role, site.introduction].filter(Boolean).join(" — ") ||
    site.publicDescription;
  return { site, description };
};

export const generateMetadata = async () => {
  "use cache";
  cacheTag(siteTag);
  const { description } = await queryHome();

  return { alternates: pageAlternates(ROUTES.HOME), description };
};

export default async function Page() {
  "use cache";
  cacheTag(siteTag);
  const { site, description } = await queryHome();
  const author = site.name.trim();

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.title,
    url: siteUrl(ROUTES.HOME),
    description,
    author: author ? { "@type": "Person", name: author } : undefined,
  } satisfies WithContext<WebSite>;

  return (
    <>
      <JsonLd data={website} />
      <ReadingDesk site={site} />
    </>
  );
}
