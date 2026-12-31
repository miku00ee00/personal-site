"use client";
import dynamic from "next/dynamic";

import { ContentList } from "#dashboard/components/content/list/content-list.component";
import { useContentList } from "#dashboard/components/content/list/content-list.hook";
import { VisibilityControl } from "#dashboard/components/content/visibility-control.component";
import { Loading } from "#dashboard/components/loading.component";
import type { ContentSummary } from "#modules/content/content.schema";
import type { ThoughtFeedItem } from "#site/components/content/content-feed.type";
import { ThoughtsFeed } from "#site/components/content/thoughts-feed.component";

import { deleteThought, setThoughtStatus } from "./_actions/thought.actions";
type ManagedThought = ContentSummary & ThoughtFeedItem & { heading: string };
const ThoughtEditor = dynamic(
  () => import("./_components/thought-editor.component"),
  {
    ssr: false,
    loading: () => <Loading />,
  },
);
export default function Thoughts({
  items: rows,
}: Readonly<{ items: readonly ManagedThought[] }>) {
  const { edit, actions, visible, visibility } = useContentList({
    Editor: ThoughtEditor,
    subject: "thought",
    remove: deleteThought,
    setStatus: setThoughtStatus,
  });
  const items = visible(rows);
  return (
    <ContentList
      title="Thoughts"
      createLabel="New Thought"
      onCreate={() => edit()}
    >
      {items.length > 0 && (
        <ThoughtsFeed
          items={items}
          visibility={(item) => (
            <VisibilityControl
              {...visibility(item)}
              label={`Visibility of ${item.heading || "thought"}`}
            />
          )}
          actions={actions}
        />
      )}
    </ContentList>
  );
}
