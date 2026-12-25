import { requireAdminPage } from "#lib/server/auth/session.service";
import { listContent } from "#lib/server/content/content.service";

import ContentList from "../_components/content/content-list.component";
import {
  pageIndexSchema,
  type PaginatedPageProps,
} from "../_lib/pagination.schema";

export default async function Page({ searchParams }: PaginatedPageProps) {
  await requireAdminPage();
  const page = pageIndexSchema.parse((await searchParams).page);
  const { items, hasMore } = await listContent("posts", page);
  const posts = items.map(({ id, published_at, status, title }) => ({
    id,
    published_at,
    status,
    title,
  }));
  return (
    <ContentList kind="posts" items={posts} page={page} hasMore={hasMore} />
  );
}
