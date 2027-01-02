import * as Effect from "effect/Effect";
import { io } from "next/cache";

import { queryPlaylist } from "#/services/audio.service";
import { getSite } from "#app/_queries";
import { runApp } from "#modules/app.layer";

import HomepageEditor from "./page.client";

export const metadata = { title: "Homepage" };

export default async function Page() {
  await io();
  const [configuration, audioAssets] = await Effect.all(
    [Effect.promise(() => getSite()), queryPlaylist],
    { concurrency: 2 },
  ).pipe(runApp);
  return <HomepageEditor initial={configuration} assets={audioAssets} />;
}
