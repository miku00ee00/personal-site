import * as stylex from "@stylexjs/stylex";
import { Suspense } from "react";

import DocumentView from "#components/ui/blocknote/document-view.component";
import { ThoughtsFeed } from "#components/ui/content/thoughts-feed.component";
import { renderCachedDocument } from "#lib/server/content/document-cache.service";
import { listPublicContent } from "#lib/server/content/public-content.service";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";
import { pageAlternates } from "#lib/shared/routes/site-metadata.helper";

import { ContentShell } from "../_components/layout/content-shell.component";
import { contentStyles as styles } from "../_components/layout/public-content.style";
import {
  RouteReady,
  RoutePending,
} from "../_components/layout/route-ready.component";

export const metadata = {
  title: "Thoughts",
  description: defaultDictionary.meta.thoughtsDescription,
  alternates: pageAlternates(ROUTES.THOUGHTS),
};

async function Thoughts() {
  const items = await listPublicContent("thoughts");
  const thoughts = await Promise.all(
    items.map(async (item) => ({
      id: item.id,
      published_at: item.published_at,
      body: (
        <div {...stylex.props(styles.body)}>
          <DocumentView
            html={
              item.document ? await renderCachedDocument(item.document) : ""
            }
          />
        </div>
      ),
    })),
  );
  const total = <strong {...stylex.props(styles.total)}>{items.length}</strong>;
  const characters = items.reduce((sum, item) => sum + item.characterCount, 0);
  return (
    <RouteReady href="/thoughts">
      <ContentShell>
        <h1 tabIndex={-1} {...stylex.props(styles.title)}>
          Thoughts
        </h1>
        <p {...stylex.props(styles.description)}>
          Just some random ramblings. Total {total} entries, approx{" "}
          <strong {...stylex.props(styles.total)}>{characters}</strong>{" "}
          characters.
        </p>
        {items.length === 0 ? (
          <p {...stylex.props(styles.description)}>
            Nothing here yet. Check back soon.
          </p>
        ) : (
          <ThoughtsFeed items={thoughts} />
        )}
      </ContentShell>
    </RouteReady>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<RoutePending />}>
      <Thoughts />
    </Suspense>
  );
}
