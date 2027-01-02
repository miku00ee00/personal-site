import * as stylex from "@stylexjs/stylex";
import { ExternalLink } from "lucide-react";
import { io } from "next/cache";
import { Suspense } from "react";

import { queryPlaylist } from "#/services/audio.service";
import { getSite } from "#app/_queries";
import { Loading } from "#dashboard/components/loading.component";
import { PageShell } from "#dashboard/components/page-shell.component";
import { runApp } from "#modules/app.layer";
import { ROUTES } from "#modules/routes/routes.const";

import { editorStyles as styles } from "./_components/homepage-editor.style";
import {
  HomepageActions,
  HomepageEditor,
  HomepageForm,
  Recordings,
} from "./page.client";

export const metadata = { title: "Homepage" };

const MusicLibrary = async () => (
  <Recordings assets={await queryPlaylist.pipe(runApp)} />
);

export default async function Page() {
  await io();
  return (
    <HomepageEditor initial={await getSite()}>
      <PageShell
        title="Homepage"
        actions={
          <div {...stylex.props(styles.toolbar)}>
            <a
              href={ROUTES.HOME}
              target="_blank"
              rel="noreferrer"
              {...stylex.props(styles.link)}
            >
              View homepage <ExternalLink size={13} aria-hidden />
            </a>
            <HomepageActions />
          </div>
        }
      >
        <HomepageForm>
          <Suspense fallback={<Loading compact />}>
            <MusicLibrary />
          </Suspense>
        </HomepageForm>
      </PageShell>
    </HomepageEditor>
  );
}
