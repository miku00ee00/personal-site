import { desc } from "drizzle-orm";
import * as Effect from "effect/Effect";

import { posts } from "#db/db.table";
import { Database, runApp } from "#modules/app.layer";

import Posts from "./page.client";

export const metadata = { title: "Posts" };

export default async function Page() {
  const { id, title, status, published_at } = posts;
  const items = await Effect.gen(function* () {
    const db = yield* Database;
    return yield* db
      .select({ id, title, status, published_at })
      .from(posts)
      .orderBy(desc(published_at), id);
  }).pipe(runApp);
  return <Posts items={items} />;
}
