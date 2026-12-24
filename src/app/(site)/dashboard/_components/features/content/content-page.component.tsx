import * as stylex from "@stylexjs/stylex";
import { Suspense } from "react";
import { z } from "zod";

import { requireAdminPage } from "#lib/server/auth/session.service";
import { listContent } from "#lib/server/content/content.service";
import type { ContentKind } from "#lib/shared/content/content.schema";
import DocumentView from "#site/components/ui/blocknote/document-view.component";
import { feedStyles } from "#site/components/ui/content/content-feed.style";
import Loading from "#site/components/ui/loading.component";
import { renderCachedDocument } from "#site/lib/server/content/document-cache.service";

import ContentList from "./content-list.component";

type Props = Readonly<{
  kind: ContentKind;
  searchParams: Promise<{ page?: string }>;
}>;
async function ContentPageData({ kind, searchParams }: Props) {
  await requireAdminPage();
  const page = z.coerce
    .number()
    .int()
    .min(0)
    .max(100000)
    .catch(0)
    .parse((await searchParams).page ?? 0);
  const { items, hasMore } = await listContent(kind, page);
  if (kind === "posts") {
    const summaries = items.map(({ id, published_at, status, title }) => ({
      id,
      published_at,
      status,
      title,
    }));
    return (
      <ContentList
        kind={kind}
        items={summaries}
        page={page}
        hasMore={hasMore}
      />
    );
  }
  const thoughts = await Promise.all(
    items.map(async ({ content, ...summary }) => ({
      ...summary,
      body: (
        <div {...stylex.props(feedStyles.body)}>
          <DocumentView html={await renderCachedDocument(content)} />
        </div>
      ),
    })),
  );
  return (
    <ContentList kind={kind} items={thoughts} page={page} hasMore={hasMore} />
  );
}

export default function ContentPage(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <ContentPageData {...props} />
    </Suspense>
  );
}
