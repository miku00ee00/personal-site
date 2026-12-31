import * as stylex from "@stylexjs/stylex";
import { and, eq } from "drizzle-orm";
import * as Effect from "effect/Effect";
import { cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import type { BlogPosting, WithContext } from "schema-dts";
import { z } from "zod";

import { posts } from "#db/db.table";
import { Database, runApp } from "#modules/app.layer";
import { CACHE_TAGS } from "#modules/cache";
import { ROUTES } from "#modules/routes/routes.const";
import {
  birdIcons,
  pageAlternates,
  siteUrl,
} from "#modules/routes/site-metadata.helper";
import { articleStyles } from "#site/components/blocknote/article.style";
import { DocumentView } from "#site/components/blocknote/document-view.component";
import { formatTime } from "#site/helpers/time/date.helper";
import { renderArticleDocument } from "#site/services/content/document-render.service";

import { JsonLd } from "../../_components/json-ld.component";
import { ContentShell } from "../../_components/layout/content-shell.component";
import { contentStyles as styles } from "../../_components/layout/public-content.style";
import { ArticleToc } from "./_components/article-toc.component";
import { tocStyles } from "./_components/article-toc.style";

type Props = Readonly<{ params: Promise<{ id: string }> }>;

// PageTransition keeps the curtain up while the route resolves.
export const instant = false;

const queryPost = async (postId: string) => {
  "use cache";
  if (!z.uuid().safeParse(postId).success) notFound();
  cacheTag(CACHE_TAGS.post(postId));

  const { id, title, published_at, excerpt, content, status } = posts;
  const post = await Effect.gen(function* () {
    const db = yield* Database;
    const rows = yield* db
      .select({ id, title, published_at, excerpt, content })
      .from(posts)
      .where(and(eq(id, postId), eq(status, "show")));
    return rows.at(0);
  }).pipe(runApp);

  return post ?? notFound();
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
  const { html, headings } = await renderArticleDocument(post.content).pipe(
    runApp,
  );
  return (
    <div {...stylex.props(headings.length > 0 && tocStyles.layout)}>
      <ContentShell as="article" id="post-article">
        <JsonLd data={article} />
        <header>
          <h1
            tabIndex={-1}
            {...stylex.props(styles.title, styles.articleTitle)}
          >
            {post.title}
          </h1>
          <time dateTime={post.published_at} {...stylex.props(styles.date)}>
            {formatTime(post.published_at)}
          </time>
        </header>
        <div
          data-article-body
          {...stylex.props(styles.body, articleStyles.body)}
        >
          <DocumentView html={html} />
        </div>
      </ContentShell>
      {headings.length > 0 && <ArticleToc headings={headings} />}
    </div>
  );
}
