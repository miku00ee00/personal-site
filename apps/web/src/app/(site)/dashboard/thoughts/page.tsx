import * as stylex from "@stylexjs/stylex";
import { desc } from "drizzle-orm";
import * as Effect from "effect/Effect";
import { cacheLife, cacheTag } from "next/cache";

import { ContentList } from "#dashboard/components/content/list/content-list.component";
import { thoughts } from "#db/db.table";
import { Database, runApp } from "#modules/app.layer";
import { CACHE_TAGS } from "#modules/cache";
import { documentTitle } from "#modules/content/document.helper";
import { ROUTES } from "#modules/routes/routes.const";
import { DocumentView } from "#site/components/blocknote/document-view.component";
import { feedStyles } from "#site/components/content/content-feed.style";
import { ThoughtsFeed } from "#site/components/content/thoughts-feed.component";

import { ThoughtActions } from "./page.client";

const { id, content, status, published_at } = thoughts;

export const metadata = { title: "Thoughts" };

export default async function Page() {
  "use cache";
  // Exclude drafts from prerendered route segments.
  cacheLife({ stale: 0 });
  cacheTag(CACHE_TAGS.thoughts);

  const items = await Effect.gen(function* () {
    const db = yield* Database;
    return yield* db
      .select({ id, content, status, published_at })
      .from(thoughts)
      .orderBy(desc(published_at), id);
  }).pipe(runApp);
  const entries = items.map(({ content, ...summary }) => ({
    ...summary,
    heading: documentTitle(content),
    body: (
      <div {...stylex.props(feedStyles.body)}>
        <DocumentView content={content} />
      </div>
    ),
  }));
  return (
    <ContentList
      title="Thoughts"
      createLabel="New Thought"
      href={ROUTES.DASHBOARD.NEW_THOUGHT}
    >
      {entries.length > 0 && (
        <ThoughtsFeed
          items={entries}
          actions={({ id, status, heading }) => (
            <ThoughtActions id={id} status={status} heading={heading} />
          )}
        />
      )}
    </ContentList>
  );
}
