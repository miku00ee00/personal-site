import * as stylex from "@stylexjs/stylex";
import { desc } from "drizzle-orm";

import { requireAdminPage } from "#lib/server/auth/session.service";
import { db } from "#lib/server/db/db.instance";
import { thoughts } from "#lib/server/db/db.table";
import { documentTitle } from "#lib/shared/content/document.helper";
import DocumentView from "#site/components/ui/blocknote/document-view.component";
import { feedStyles } from "#site/components/ui/content/content-feed.style";
import { renderCachedDocument } from "#site/lib/server/content/document-cache.service";

import ThoughtsList from "./_components/thoughts-list.component";

export default async function Page() {
  await requireAdminPage();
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
  return <ThoughtsList items={entries} />;
}
