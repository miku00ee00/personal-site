import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { after } from "next/server";
import { Suspense } from "react";

import { readPublicPlaylist } from "#lib/server/audio/audio-assets.service";
import { increment } from "#lib/server/statistics/statistics.service";

import { Playback } from "./playback.component";

const VisitCounter = async () => {
  const destination = (await headers()).get("sec-fetch-dest");
  if (destination === "iframe" || destination === "frame") return null;

  after(async () => {
    await increment("desk.visits").catch((error: unknown) =>
      console.error("Could not count visit.", error),
    );
  });
  return null;
};

const PublicPlayback = async () => {
  const tracks = await readPublicPlaylist().catch((error: unknown) => {
    unstable_rethrow(error);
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
