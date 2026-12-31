import * as stylex from "@stylexjs/stylex";
import { desc, eq } from "drizzle-orm";
import * as Effect from "effect/Effect";
import { sumBy } from "es-toolkit";
import { cacheTag } from "next/cache";
import type { BlogPosting, ItemList, ListItem, WithContext } from "schema-dts";

import { posts } from "#db/db.table";
import { Database, runApp } from "#modules/app.layer";
import { CACHE_TAGS } from "#modules/cache";
import { ROUTES } from "#modules/routes/routes.const";
import {
  birdIcons,
  pageAlternates,
  siteUrl,
} from "#modules/routes/site-metadata.helper";
import { color } from "#site/design/tokens/color.stylex";
import { media, shape, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";
import { formatTime } from "#site/helpers/time/date.helper";

import { JsonLd } from "../_components/json-ld.component";
import { ContentShell } from "../_components/layout/content-shell.component";
import { contentStyles } from "../_components/layout/public-content.style";
import { PublicLink } from "../_components/layout/public-link.component";
import { foundation } from "../_design/foundation.style";

// PageTransition keeps the curtain up while the route resolves.
export const instant = false;

const styles = stylex.create({
  title: {
    fontFamily: font.body,
    fontWeight: font.bold,
    fontSize: "clamp(36px, 5vw, 48px)",
  },
  summary: {
    color: color.muted,
    fontSize: font.bodySize,
    lineHeight: 1.8,
    marginBottom: space.lg,
  },
  total: { color: color.text, fontWeight: font.semibold },
  years: { display: "flex", flexDirection: "column", gap: space.xl },
  heading: {
    display: "flex",
    gap: space.sm,
    alignItems: "baseline",
    fontSize: font.heading,
    fontWeight: font.bold,
    marginBottom: space.md,
  },
  count: {
    color: color.muted,
    fontSize: font.bodySize,
    fontWeight: font.regular,
  },
  list: {
    listStyleType: "none",
    margin: 0,
    padding: 0,
  },
  row: {
    display: "grid",
    width: "100%",
    gridTemplateColumns: {
      default: "minmax(0, 1fr) auto",
      [media.phone]: "minmax(0, 1fr)",
    },
    alignItems: "center",
    columnGap: space.sm,
    rowGap: { default: 0, [media.phone]: space.xxs },
    paddingBlock: { default: 0, [media.phone]: space.xs },
    paddingLeft: { default: space.lg, [media.phone]: space.sm },
    paddingRight: space.xs,
    borderLeftWidth: shape.fine,
    borderLeftStyle: "solid",
    borderLeftColor: {
      default: color.line,
      ":hover": color.accent,
      ":focus-visible": color.accent,
      ":active": color.accent,
    },
    minHeight: shape.touch,
    backgroundColor: {
      default: "transparent",
      ":hover": color.surfaceMuted,
      ":focus-visible": color.surfaceMuted,
      ":active": color.surfaceStrong,
    },
    transitionProperty: "background-color, border-color",
    transitionDuration: motionToken.fast,
    fontSize: { default: font.navigation, [media.phone]: font.control },
    lineHeight: 1.6,
  },
  link: {
    minWidth: 0,
    color: color.text,
    whiteSpace: { default: "nowrap", [media.phone]: "normal" },
    overflow: { default: "hidden", [media.phone]: "visible" },
    overflowWrap: "anywhere",
    textOverflow: { default: "ellipsis", [media.phone]: "clip" },
  },
  date: {
    justifySelf: "end",
    fontSize: { default: font.control, [media.phone]: font.small },
    color: color.muted,
    whiteSpace: "nowrap",
    lineHeight: 1.6,
  },
});

const queryPosts = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.posts);

  const { id, title, published_at, character_count, status } = posts;
  return Effect.gen(function* () {
    const db = yield* Database;
    const items = yield* db
      .select({ id, title, published_at, character_count })
      .from(posts)
      .where(eq(status, "show"))
      .orderBy(desc(published_at), id);

    return {
      items,
      characters: sumBy(items, (post) => post.character_count),
    };
  }).pipe(runApp);
};

export const generateMetadata = async () => {
  "use cache";
  cacheTag(CACHE_TAGS.posts);
  const { characters, items } = await queryPosts();

  return {
    title: "Posts",
    icons: birdIcons("reading"),
    description: `Explore ${items.length} posts and ${characters.toLocaleString("en-US")} characters about technology, life, and everything in between.`,
    alternates: pageAlternates(ROUTES.POSTS),
  };
};

export default async function Page() {
  "use cache";
  cacheTag(CACHE_TAGS.posts);
  const { items, characters: characterCount } = await queryPosts();

  const list = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    numberOfItems: items.length,
    itemListElement: items.map(
      ({ id, title, published_at }, index): ListItem => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "BlogPosting",
          headline: title,
          url: siteUrl(ROUTES.POST(id)),
          datePublished: published_at,
        } satisfies BlogPosting,
      }),
    ),
  } satisfies WithContext<ItemList>;
  const years = Map.groupBy(items, (post) =>
    formatTime(post.published_at, "YYYY"),
  );

  const total = <strong {...stylex.props(styles.total)}>{items.length}</strong>;
  const characters = (
    <strong {...stylex.props(styles.total)}>
      {characterCount.toLocaleString("en-US")}
    </strong>
  );
  const rss = (
    <a href={ROUTES.RSS} {...stylex.props(styles.total, foundation.focus)}>
      Subscribe via RSS
    </a>
  );

  const description =
    "Writings and articles about tech, life, and everything in between.";

  return (
    <ContentShell>
      <JsonLd data={list} />
      <h1 tabIndex={-1} {...stylex.props(contentStyles.title, styles.title)}>
        Posts
      </h1>
      <p {...stylex.props(styles.summary)}>
        {description} Total {total} posts, approx {characters} characters. {rss}
      </p>
      {items.length === 0 && (
        <p {...stylex.props(styles.summary)}>
          Nothing here yet. Check back soon.
        </p>
      )}
      <div {...stylex.props(styles.years)}>
        {Array.from(years, ([year, posts]) => (
          <section key={year} aria-labelledby={`year-${year}`}>
            <h2 id={`year-${year}`} {...stylex.props(styles.heading)}>
              {year}
              <span {...stylex.props(styles.count)}>({posts.length})</span>
            </h2>
            <ul {...stylex.props(styles.list)}>
              {posts.map((post) => (
                <li key={post.id}>
                  <PublicLink
                    href={ROUTES.POST(post.id)}
                    title={post.title}
                    {...stylex.props(styles.row, foundation.focus)}
                  >
                    <span {...stylex.props(styles.link)}>{post.title}</span>
                    <time
                      dateTime={post.published_at}
                      {...stylex.props(styles.date)}
                    >
                      {formatTime(post.published_at)}
                    </time>
                  </PublicLink>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </ContentShell>
  );
}
