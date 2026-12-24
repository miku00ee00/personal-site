import { Suspense } from "react";

import { listAudioAssets } from "#lib/server/audio/audio-assets.service";
import { requireAdminPage } from "#lib/server/auth/session.service";
import { readAdminDeskConfiguration } from "#lib/server/desk/desk-configuration.service";
import Loading from "#site/components/ui/loading.component";

import HomepageEditor from "../_components/features/home/home-editor.component";

// The import request includes transcoding and spectrum generation.
export const maxDuration = 300;

async function HomepageData() {
  await requireAdminPage();
  const [configuration, audioAssets] = await Promise.all([
    readAdminDeskConfiguration(),
    listAudioAssets(),
  ]);
  return <HomepageEditor initial={configuration} assets={audioAssets} />;
}

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <HomepageData />
    </Suspense>
  );
}
