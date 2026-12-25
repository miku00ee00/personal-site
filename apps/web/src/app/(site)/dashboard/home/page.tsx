import { listAudioAssets } from "#lib/server/audio/audio-assets.service";
import { requireAdminPage } from "#lib/server/auth/session.service";
import { queryConfig } from "#lib/server/config/config.service";
import { SITE } from "#lib/shared/config";

import HomepageEditor from "./_components/homepage-editor.component";

// The import request includes transcoding and spectrum generation.
export const maxDuration = 300;

export default async function Page() {
  await requireAdminPage();
  const [configuration, audioAssets] = await Promise.all([
    queryConfig(SITE),
    listAudioAssets(),
  ]);
  return <HomepageEditor initial={configuration} assets={audioAssets} />;
}
