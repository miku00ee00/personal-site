import * as stylex from "@stylexjs/stylex";
import { desc } from "drizzle-orm";

import { requireAuth } from "#/services/auth/session.service";
import { db } from "#db/db.instance";
import { thoughts } from "#db/db.table";
import { documentTitle } from "#modules/content/document.helper";
import { DocumentView } from "#site/components/blocknote/document-view.component";
import { feedStyles } from "#site/components/content/content-feed.style";
import { renderCachedDocument } from "#site/services/content/document-cache.service";

import Thoughts from "./page.client";

export const metadata = { title: "Thoughts" };

export default async function Page() {
  await requireAuth("redirect");
  const { id, content, status, published_at } = thoughts;
  const items = await db
    .select({ id, content, status, published_at })
    .from(thoughts)
    .orderBy(desc(published_at), id);
  const entries = await Promise.all(
    items.map(async ({ content, ...summary }) => ({
      ...summary,
      heading: documentTitle(content),
      body: (
        <div {...stylex.props(feedStyles.body)}>
          <DocumentView html={await renderCachedDocument(content)} />
        </div>
      ),
    })),
  );
  return <Thoughts items={entries} />;
}
