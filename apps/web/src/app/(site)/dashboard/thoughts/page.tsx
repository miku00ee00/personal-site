import * as stylex from "@stylexjs/stylex";
import { desc } from "drizzle-orm";
import * as Effect from "effect/Effect";

import { requireAuthOrRedirect } from "#/services/auth/session.service";
import { thoughts } from "#db/db.table";
import { Database, runApp } from "#modules/app.layer";
import { documentTitle } from "#modules/content/document.helper";
import { DocumentView } from "#site/components/blocknote/document-view.component";
import { feedStyles } from "#site/components/content/content-feed.style";

import Thoughts from "./page.client";

export const metadata = { title: "Thoughts" };

export default async function Page() {
  const { id, content, status, published_at } = thoughts;
  const items = await requireAuthOrRedirect.pipe(
    Effect.andThen(
      Effect.gen(function* () {
        const db = yield* Database;
        return yield* db
          .select({ id, content, status, published_at })
          .from(thoughts)
          .orderBy(desc(published_at), id);
      }),
    ),
    runApp,
  );
  const entries = items.map(({ content, ...summary }) => ({
    ...summary,
    heading: documentTitle(content),
    body: (
      <div {...stylex.props(feedStyles.body)}>
        <DocumentView content={content} />
      </div>
    ),
  }));
  return <Thoughts items={entries} />;
}
