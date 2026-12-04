import { Suspense } from "react";

import { readPublicDeskConfiguration } from "#lib/server/desk/desk-configuration.service";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";
import { pageAlternates } from "#lib/shared/routes/site-metadata.helper";

import { ReadingDesk } from "./_components/desk/reading-desk.component";
import { DisplayGuestbook } from "./_components/display/display-guestbook.component";
import { DisplayStats } from "./_components/display/display-stats.component";
import {
  RoutePending,
  RouteReady,
} from "./_components/layout/route-ready.component";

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

async function HomeDesk() {
  const configuration = await readPublicDeskConfiguration();
  return (
    <RouteReady href="/">
      <ReadingDesk
        items={configuration.items}
        programs={{
          stats: <DisplayStats />,
          guestbook: <DisplayGuestbook />,
        }}
      />
    </RouteReady>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<RoutePending />}>
      <HomeDesk />
    </Suspense>
  );
}
