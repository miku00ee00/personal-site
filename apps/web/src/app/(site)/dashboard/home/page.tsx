import { listAudioAssets } from "#lib/server/audio/audio-assets.service";
import { requireAdminPage } from "#lib/server/auth/session.service";
import { readAdminDeskConfiguration } from "#lib/server/desk/desk-configuration.service";

import HomepageEditor from "./_components/homepage-editor.component";

// The import request includes transcoding and spectrum generation.
export const maxDuration = 300;

export default async function Page() {
  await requireAdminPage();
  const [configuration, audioAssets] = await Promise.all([
    readAdminDeskConfiguration(),
    listAudioAssets(),
  ]);
  return <HomepageEditor initial={configuration} assets={audioAssets} />;
}
