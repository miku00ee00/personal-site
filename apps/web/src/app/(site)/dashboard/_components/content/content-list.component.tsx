"use client";
import * as stylex from "@stylexjs/stylex";
import { Plus } from "lucide-react";
import Link from "next/link";

import type { ContentSummary } from "#lib/shared/content/content.schema";
import type { PostSummary } from "#lib/shared/content/post.schema";
import Button from "#site/components/ui/button.component";
import type { ThoughtFeedItem } from "#site/components/ui/content/content-feed.type";
import { ThoughtsFeed } from "#site/components/ui/content/thoughts-feed.component";

import DashboardShell from "../layout/dashboard-shell.component";
import { ContentActions } from "./content-actions.component";
import { useContentList } from "./content-list.hook";
import { listStyles as styles } from "./content-list.style";
import { contentLabels } from "./content.const";
import { PostsList } from "./posts-list.component";
import { VisibilityControl } from "./visibility-control.component";

type ManagedThought = ContentSummary & ThoughtFeedItem & { heading: string };

export default function ContentList({
  kind,
  items,
  page,
  hasMore,
}: Readonly<
  {
    page: number;
    hasMore: boolean;
  } & (
    | { kind: "posts"; items: readonly PostSummary[] }
    | { kind: "thoughts"; items: readonly ManagedThought[] }
  )
>) {
  const { pending, visible, visibility, edit, remove } = useContentList(kind);
  const subject = contentLabels[kind].singular;
  const thoughtVisibility = (item: ManagedThought) => (
    <VisibilityControl
      {...visibility(item)}
      label={`Visibility of ${item.heading || subject.toLowerCase()}`}
    />
  );
  const actions = (item: ContentSummary) => (
    <ContentActions
      pending={pending(item)}
      onEdit={() => edit(item.id)}
      onDelete={() => remove(item)}
    />
  );
  return (
    <DashboardShell
      title={contentLabels[kind].plural}
      actions={
        <Button onClick={() => edit()}>
          <Plus size={18} aria-hidden />
          New {subject}
        </Button>
      }
    >
      <div {...stylex.props(styles.list)}>
        {visible<ContentSummary>(items).length === 0 && (
          <p {...stylex.props(styles.meta)}>No content here yet.</p>
        )}
        {kind === "posts" && items.length > 0 && (
          <PostsList
            onEdit={edit}
            items={visible(items)}
            pending={pending}
            visibility={visibility}
            actions={actions}
          />
        )}
        {kind === "thoughts" && (
          <ThoughtsFeed
            items={visible(items)}
            page={page}
            visibility={thoughtVisibility}
            actions={actions}
          />
        )}
        {(page > 0 || hasMore) && (
          <nav aria-label="Content pages" {...stylex.props(styles.pagination)}>
            {page > 0 && <Link href={`?page=${page - 1}`}>Previous</Link>}
            <span>Page {page + 1}</span>
            {hasMore && <Link href={`?page=${page + 1}`}>Next</Link>}
          </nav>
        )}
      </div>
    </DashboardShell>
  );
}
