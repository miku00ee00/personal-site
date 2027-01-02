import { cacheLife } from "next/cache";
import { headers } from "next/headers";
import { after, connection } from "next/server";
import { Suspense } from "react";

import { queryPlaylist } from "#/services/audio.service";
import { incrementConfig } from "#/services/config.service";
import { runApp } from "#modules/app.layer";
import { VISITS } from "#modules/config";

import { Playback } from "./playback.component";

const VisitCounter = async () => {
  const destination = (await headers()).get("sec-fetch-dest");
  if (destination === "iframe" || destination === "frame") return null;

  // Register the visit only for a real request, never during prerendering.
  await connection();
  after(() =>
    incrementConfig(VISITS, 1)
      .pipe(runApp)
      .catch((error: unknown) =>
        console.error("Could not count visit.", error),
      ),
  );
  return null;
};

const getPlaylist = async () => {
  "use cache";
  cacheLife({ revalidate: 60, expire: 5 * 60 });
  return queryPlaylist.pipe(runApp);
};

const PublicPlayback = async () => {
  await connection();
  const tracks = await getPlaylist().catch((error: unknown) => {
    console.error("Could not load the public playlist.", error);
    return [];
  });
  return <Playback tracks={tracks} />;
};

export const PublicServices = () => (
  <>
    <Suspense fallback={null}>
      <VisitCounter />
    </Suspense>
    <Suspense fallback={null}>
      <PublicPlayback />
    </Suspense>
  </>
);
