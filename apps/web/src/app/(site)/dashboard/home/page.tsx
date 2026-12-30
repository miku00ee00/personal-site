import { listAudioAssets } from "#/services/audio/assets.service";
import { requireAuth } from "#/services/auth/session.service";
import { SITE } from "#modules/config";
import { queryConfig } from "#modules/config/config.service";

import HomepageEditor from "./page.client";

export const metadata = { title: "Homepage" };

// The import request includes transcoding and spectrum generation.
export const maxDuration = 300;

export default async function Page() {
  await requireAuth("redirect");
  const [configuration, audioAssets] = await Promise.all([
    queryConfig(SITE),
    listAudioAssets(),
  ]);
  return <HomepageEditor initial={configuration} assets={audioAssets} />;
}
