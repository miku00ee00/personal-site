import { desc } from "drizzle-orm";

import { requireAuth } from "#/services/auth/session.service";
import { db } from "#db/db.instance";
import { posts } from "#db/db.table";

import Posts from "./page.client";

export const metadata = { title: "Posts" };

export default async function Page() {
  await requireAuth("redirect");
  const { id, title, status, published_at } = posts;
  const items = await db
    .select({ id, title, status, published_at })
    .from(posts)
    .orderBy(desc(published_at), id);
  return <Posts items={items} />;
}
