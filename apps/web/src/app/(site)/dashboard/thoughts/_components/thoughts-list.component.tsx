"use client";
import dynamic from "next/dynamic";

import {
  deleteThought,
  setThoughtStatus,
} from "#lib/server/actions/thought.actions";
import type { ThoughtSummary } from "#lib/shared/content/thought.schema";
import type { ThoughtFeedItem } from "#site/components/ui/content/content-feed.type";
import { ThoughtsFeed } from "#site/components/ui/content/thoughts-feed.component";

import ContentList from "../../_components/content/content-list.component";
import { useContentList } from "../../_components/content/content-list.hook";
import { VisibilityControl } from "../../_components/content/visibility-control.component";
import Loading from "../../_components/loading.component";
type ManagedThought = ThoughtSummary & ThoughtFeedItem & { heading: string };
const ThoughtEditor = dynamic(() => import("./thought-editor.component"), {
  ssr: false,
  loading: () => <Loading />,
});
export default function ThoughtsList({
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
