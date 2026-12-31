import * as stylex from "@stylexjs/stylex";
import { desc, eq } from "drizzle-orm";
import * as Effect from "effect/Effect";
import { sumBy } from "es-toolkit";
import { cacheTag } from "next/cache";
import type { BlogPosting, ItemList, ListItem, WithContext } from "schema-dts";

import { thoughts } from "#db/db.table";
import { Database, runApp } from "#modules/app.layer";
import { CACHE_TAGS } from "#modules/cache";
import { ROUTES } from "#modules/routes/routes.const";
import {
  birdIcons,
  pageAlternates,
  siteUrl,
} from "#modules/routes/site-metadata.helper";
import { DocumentView } from "#site/components/blocknote/document-view.component";
import { ThoughtsFeed } from "#site/components/content/thoughts-feed.component";

import { JsonLd } from "../_components/json-ld.component";
import { ContentShell } from "../_components/layout/content-shell.component";
import { contentStyles as styles } from "../_components/layout/public-content.style";

// PageTransition keeps the curtain up while the route resolves.
export const instant = false;

const queryThoughts = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.thoughts);

  const { id, published_at, content, character_count, excerpt, status } =
    thoughts;
  return Effect.gen(function* () {
    const db = yield* Database;
    const items = yield* db
      .select({ id, published_at, content, character_count, excerpt })
      .from(thoughts)
      .where(eq(status, "show"))
      .orderBy(desc(published_at), id);

    return {
      items,
      characters: sumBy(items, (item) => item.character_count),
    };
  }).pipe(runApp);
};

export const generateMetadata = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.thoughts);
  const { items, characters } = await queryThoughts();

  return {
    title: "Thoughts",
    icons: birdIcons("singing"),
    description: `Explore ${items.length} short notes on everyday life, totaling ${characters.toLocaleString("en-US")} characters.`,
    alternates: pageAlternates(ROUTES.THOUGHTS),
  };
};

export default async function Page() {
  "use cache";
  cacheTag(CACHE_TAGS.thoughts);
  const { items, characters: characterCount } = await queryThoughts();

  const list = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    url: siteUrl(ROUTES.THOUGHTS),
    numberOfItems: items.length,
    itemListElement: items.map(
      ({ published_at, excerpt }, index): ListItem => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "BlogPosting",
          datePublished: published_at,
          description: excerpt || undefined,
        } satisfies BlogPosting,
      }),
    ),
  } satisfies WithContext<ItemList>;

  const entries = items.map(({ id, published_at, content }) => ({
    id,
    published_at,
    body: (
      <div {...stylex.props(styles.body)}>
        <DocumentView content={content} />
      </div>
    ),
  }));
  const total = <strong {...stylex.props(styles.total)}>{items.length}</strong>;
  const characters = (
    <strong {...stylex.props(styles.total)}>{characterCount}</strong>
  );
  const description = "Just some random ramblings.";

  return (
    <ContentShell>
      <JsonLd data={list} />
      <h1 tabIndex={-1} {...stylex.props(styles.title)}>
        Thoughts
      </h1>
      <p {...stylex.props(styles.description)}>
        {description} Total {total} entries, approx {characters} characters.
      </p>
      {items.length === 0 ? (
        <p {...stylex.props(styles.description)}>
          Nothing here yet. Check back soon.
        </p>
      ) : (
        <ThoughtsFeed items={entries} />
      )}
    </ContentShell>
  );
}
