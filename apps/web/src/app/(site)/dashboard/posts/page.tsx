import { requireAdminPage } from "#lib/server/auth/session.service";
import { listManagedPosts } from "#lib/server/content/content.service";

import ContentList from "../_components/content/content-list.component";
import {
  pageIndexSchema,
  type PaginatedPageProps,
} from "../_lib/pagination.schema";

export default async function Page({ searchParams }: PaginatedPageProps) {
  await requireAdminPage();
  const page = pageIndexSchema.parse((await searchParams).page);
  const { items, hasMore } = await listManagedPosts(page);
  return (
    <ContentList kind="posts" items={items} page={page} hasMore={hasMore} />
  );
}
