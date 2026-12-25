import * as stylex from "@stylexjs/stylex";

import { requireAdminPage } from "#lib/server/auth/session.service";
import { listManagedThoughts } from "#lib/server/content/content.service";
import { documentTitle } from "#lib/shared/content/document.helper";
import DocumentView from "#site/components/ui/blocknote/document-view.component";
import { feedStyles } from "#site/components/ui/content/content-feed.style";
import { renderCachedDocument } from "#site/lib/server/content/document-cache.service";

import ContentList from "../_components/content/content-list.component";
import {
  pageIndexSchema,
  type PaginatedPageProps,
} from "../_lib/pagination.schema";

export default async function Page({ searchParams }: PaginatedPageProps) {
  await requireAdminPage();
  const page = pageIndexSchema.parse((await searchParams).page);
  const { items, hasMore } = await listManagedThoughts(page);
  const thoughts = await Promise.all(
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
  return (
    <ContentList
      kind="thoughts"
      items={thoughts}
      page={page}
      hasMore={hasMore}
    />
  );
}
