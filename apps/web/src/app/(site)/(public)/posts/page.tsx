import * as stylex from "@stylexjs/stylex";
import { groupBy, sumBy } from "es-toolkit";

import { listPublicPosts } from "#lib/server/content/public-content.service";
import { defaultDictionary } from "#lib/shared/dictionary/dictionary.const";
import { ROUTES } from "#lib/shared/routes/routes.const";
import {
  birdIcons,
  pageAlternates,
} from "#lib/shared/routes/site-metadata.helper";
import { color } from "#site/design/tokens/color.stylex";
import { media, shape, space } from "#site/design/tokens/layout.stylex";
import { motionToken } from "#site/design/tokens/motion.stylex";
import { font } from "#site/design/tokens/typography.stylex";
import { formatTime } from "#site/lib/time/date.helper";

import { ContentShell } from "../_components/layout/content-shell.component";
import { contentStyles } from "../_components/layout/public-content.style";
import { PublicLink } from "../_components/layout/public-link.component";
import { foundation } from "../_design/foundation.style";

export const metadata = {
  title: "Posts",
  icons: birdIcons("reading"),
  description: defaultDictionary.meta.postsDescription,
  alternates: pageAlternates(ROUTES.POSTS),
};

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
    gridTemplateColumns: "minmax(0, 1fr) auto",
    alignItems: "center",
    columnGap: space.sm,
    rowGap: 0,
    paddingBlock: 0,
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
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  date: {
    gridColumn: "2",
    fontSize: { default: font.control, [media.phone]: font.small },
    color: color.muted,
    whiteSpace: "nowrap",
    lineHeight: 1.6,
  },
});

export default async function Page() {
  const items = await listPublicPosts();
  const characters = sumBy(items, (item) => item.characterCount);
  const years = Object.entries(
    groupBy(items, (item) => formatTime(item.published_at, "YYYY")),
  ).sort(([first], [second]) => Number(second) - Number(first));
  return (
    <ContentShell>
      <h1 tabIndex={-1} {...stylex.props(contentStyles.title, styles.title)}>
        Posts
      </h1>
      <p {...stylex.props(styles.summary)}>
        Writings and articles about tech, life, and everything in between. Total{" "}
        <strong {...stylex.props(styles.total)}>{items.length}</strong> posts,
        approx <strong {...stylex.props(styles.total)}>{characters}</strong>{" "}
        characters.{" "}
        {/* RSS is an XML document, so use a full document navigation. */}
        {/* oxlint-disable-next-line next/no-html-link-for-pages */}
        <a href="/rss.xml" {...stylex.props(styles.total, foundation.focus)}>
          Subscribe via RSS
        </a>
      </p>
      {items.length === 0 && (
        <p {...stylex.props(styles.summary)}>
          Nothing here yet. Check back soon.
        </p>
      )}
      <div {...stylex.props(styles.years)}>
        {years.map(([year, posts]) => (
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
