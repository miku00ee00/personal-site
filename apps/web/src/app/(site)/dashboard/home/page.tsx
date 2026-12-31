import * as Effect from "effect/Effect";

import { queryPlaylist } from "#/services/audio/assets.service";
import { requireAuthOrRedirect } from "#/services/auth/session.service";
import { getSite } from "#app/_queries";
import { runApp } from "#modules/app.layer";

import HomepageEditor from "./page.client";

export const metadata = { title: "Homepage" };

// The import request includes transcoding and spectrum generation.
export const maxDuration = 300;

export default async function Page() {
  const [configuration, audioAssets] = await requireAuthOrRedirect.pipe(
    Effect.andThen(
      Effect.all([Effect.promise(() => getSite()), queryPlaylist], {
        concurrency: 2,
      }),
    ),
    runApp,
  );
  return <HomepageEditor initial={configuration} assets={audioAssets} />;
}
