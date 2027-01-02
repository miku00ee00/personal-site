import { io } from "next/cache";

import { queryPlaylist } from "#/services/audio.service";
import { getSite } from "#app/_queries";
import { runApp } from "#modules/app.layer";
import { SiteContext } from "#site/components/site-context.const";

import { PlaylistContext } from "./_components/record/playlist-context.const";
import HomepageEditor from "./page.client";

export const metadata = { title: "Homepage" };
export default async function Page() {
  await io();

  return (
    <SiteContext value={await getSite()}>
      <PlaylistContext value={queryPlaylist.pipe(runApp)}>
        <HomepageEditor />
      </PlaylistContext>
    </SiteContext>
  );
}
