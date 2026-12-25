import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PublicServices } from "#components/public-services.component";
import { queryConfig } from "#lib/server/config/config.service";
import { CONFIG_KEYS } from "#lib/shared/config";
import { ROUTES } from "#lib/shared/routes/routes.const";
import {
  birdIcons,
  pageAlternates,
  siteOrigin,
} from "#lib/shared/routes/site-metadata.helper";
import { pathHash } from "#lib/shared/terminal/location.helper";

export const generateMetadata = async (): Promise<Metadata> => {
  const site = await queryConfig(CONFIG_KEYS.SITE);
  return {
    metadataBase: new URL(siteOrigin),
    title: `NestOS · ${site.title}`,
    description:
      "Explore posts, thoughts and the guestbook in a keyboard-friendly terminal.",
    alternates: pageAlternates(ROUTES.TERMINAL),
    icons: birdIcons("headphones"),
  };
};

type Props = Readonly<{
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>;

const Services = async ({ params, searchParams }: Props) => {
  const path = (await params).path?.join("/") ?? "";
  const query = await searchParams;
  const get = (name: string) => {
    const value = query[name];
    return typeof value === "string" ? value : (value?.[0] ?? null);
  };
  if (path && !pathHash(path, { get })) notFound();
  const embedded =
    get("embed") === "1" &&
    (await headers()).get("sec-fetch-dest") !== "document";
  return embedded ? null : <PublicServices />;
};

export default function TerminalPage(props: Props) {
  return (
    <Suspense fallback={null}>
      <Services {...props} />
    </Suspense>
  );
}
