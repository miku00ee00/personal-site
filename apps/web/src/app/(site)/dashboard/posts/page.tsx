import * as stylex from "@stylexjs/stylex";
import { desc } from "drizzle-orm";
import * as Effect from "effect/Effect";
import { cacheLife, cacheTag } from "next/cache";

import { ContentList } from "#dashboard/components/content/list/content-list.component";
import { listStyles as styles } from "#dashboard/components/content/list/content-list.style";
import { posts } from "#db/db.table";
import { Database, runApp } from "#modules/app.layer";
import { CACHE_TAGS } from "#modules/cache";
import { ROUTES } from "#modules/routes/routes.const";
import { formatTime } from "#site/helpers/time/date.helper";

import { PostRow } from "./page.client";

const { id, title, status, published_at } = posts;

export const metadata = { title: "Posts" };

export default async function Page() {
  "use cache";
  // Exclude drafts from prerendered route segments.
  cacheLife({ stale: 0 });
  cacheTag(CACHE_TAGS.posts);

  const items = await Effect.gen(function* () {
    const db = yield* Database;
    return yield* db
      .select({ id, title, status, published_at })
      .from(posts)
      .orderBy(desc(published_at), id);
  }).pipe(runApp);
  return (
    <ContentList
      title="Posts"
      createLabel="New Post"
      href={ROUTES.DASHBOARD.NEW_POST}
    >
      {items.length > 0 && (
        <ul aria-label="Posts" {...stylex.props(styles.posts)}>
          {items.map(({ id, title, status, published_at }) => (
            <PostRow key={id} id={id} title={title} status={status}>
              <time dateTime={published_at} {...stylex.props(styles.postDate)}>
                {formatTime(published_at)}
              </time>
            </PostRow>
          ))}
        </ul>
      )}
    </ContentList>
  );
}
