import * as stylex from "@stylexjs/stylex";
import { and, eq } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import type { BlogPosting, WithContext } from "schema-dts";
import { z } from "zod";

import { JsonLd } from "#components/json-ld.component";
import { CACHE_TAGS } from "#lib/server/cache/cache-tags.const";
import { db } from "#lib/server/db/db.instance";
import { posts } from "#lib/server/db/db.table";
import { ROUTES } from "#lib/shared/routes/routes.const";
import {
  birdIcons,
  pageAlternates,
  siteUrl,
} from "#lib/shared/routes/site-metadata.helper";
import DocumentView from "#site/components/ui/blocknote/document-view.component";
import { renderCachedArticle } from "#site/lib/server/content/document-cache.service";
import { formatTime } from "#site/lib/time/date.helper";

import { ContentShell } from "../../_components/layout/content-shell.component";
import { contentStyles as styles } from "../../_components/layout/public-content.style";
import { ArticleToc } from "./_components/article-toc.component";

type Props = Readonly<{ params: Promise<{ id: string }> }>;

// PageTransition keeps the curtain up while the route resolves.
export const instant = false;

const queryPost = async (postId: string) => {
  "use cache";
  if (!z.uuid().safeParse(postId).success) notFound();
  cacheTag(CACHE_TAGS.post(postId));

  const { id, title, published_at, excerpt, content, status } = posts;
  const rows = await db
    .select({ id, title, published_at, excerpt, content })
    .from(posts)
    .where(and(eq(id, postId), eq(status, "show")));

  return rows.at(0) ?? notFound();
};

export const generateMetadata = async ({ params }: Props) => {
  "use cache";
  const { id } = await params;
  cacheTag(CACHE_TAGS.post(id));
  const post = await queryPost(id.toLowerCase());

  return {
    title: post.title,
    icons: birdIcons("reading"),
    alternates: pageAlternates(ROUTES.POST(post.id)),
    description: Array.from(post.excerpt).slice(0, 160).join(""),
  };
};

export default async function Page({ params }: Props) {
  "use cache";
  const { id } = await params;
  cacheTag(CACHE_TAGS.post(id));
  const post = await queryPost(id.toLowerCase());

  const article = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    url: siteUrl(ROUTES.POST(post.id)),
    datePublished: post.published_at,
  } satisfies WithContext<BlogPosting>;
  const { html, headings } = await renderCachedArticle(post.content);
  return (
    <ContentShell as="article" id="post-article">
      <JsonLd data={article} />
      <header>
        <h1 tabIndex={-1} {...stylex.props(styles.title, styles.articleTitle)}>
          {post.title}
        </h1>
        <time dateTime={post.published_at} {...stylex.props(styles.date)}>
          {formatTime(post.published_at)}
        </time>
      </header>
      <div data-article-body {...stylex.props(styles.body)}>
        <DocumentView html={html} />
      </div>
      {headings.length > 0 && <ArticleToc headings={headings} />}
    </ContentShell>
  );
}
