import { desc } from "drizzle-orm";

import { requireAdminPage } from "#lib/server/auth/session.service";
import { db } from "#lib/server/db/db.instance";
import { posts } from "#lib/server/db/db.table";

import PostsList from "./_components/posts-list.component";

export default async function Page() {
  await requireAdminPage();
  const { id, title, status, published_at } = posts;
  const items = await db
    .select({ id, title, status, published_at })
    .from(posts)
    .orderBy(desc(published_at), id);
  return <PostsList items={items} />;
}
