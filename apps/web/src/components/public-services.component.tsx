import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { after, connection } from "next/server";
import { Suspense } from "react";

import { queryPlaylist } from "#/services/audio/assets.service";
import { VISITS } from "#modules/config";
import { incrementConfig } from "#modules/config/config.service";

import { Playback } from "./playback.component";

const VisitCounter = async () => {
  const destination = (await headers()).get("sec-fetch-dest");
  if (destination === "iframe" || destination === "frame") return null;

  // Register the visit only for a real request, never during prerendering.
  await connection();
  after(async () => {
    await incrementConfig(VISITS, 1).catch((error: unknown) =>
      console.error("Could not count visit.", error),
    );
  });
  return null;
};

const PublicPlayback = async () => {
  const tracks = await queryPlaylist().catch(async (error: unknown) => {
    unstable_rethrow(error);
    // Keep a temporary storage failure out of the prerendered shell.
    await connection();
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
