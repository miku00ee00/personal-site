"use client";
import * as stylex from "@stylexjs/stylex";
import { Eye, EyeOff } from "lucide-react";
import dynamic from "next/dynamic";

import { ContentList } from "#dashboard/components/content/list/content-list.component";
import { useContentList } from "#dashboard/components/content/list/content-list.hook";
import { listStyles as styles } from "#dashboard/components/content/list/content-list.style";
import { Loading } from "#dashboard/components/loading.component";
import type { PostSummary } from "#modules/content/post.schema";
import { formatTime } from "#site/helpers/time/date.helper";

import { deletePost, setPostStatus } from "./_actions/post.actions";
const PostEditor = dynamic(
  () => import("./_components/post-editor.component"),
  {
    ssr: false,
    loading: () => <Loading />,
  },
);
export default function Posts({
  items: rows,
}: Readonly<{ items: readonly PostSummary[] }>) {
  const { edit, actions, visible, visibility, pending } = useContentList({
    Editor: PostEditor,
    subject: "post",
    remove: deletePost,
    setStatus: setPostStatus,
  });
  const items = visible(rows);
  return (
    <ContentList title="Posts" createLabel="New Post" onCreate={() => edit()}>
      {items.length > 0 && (
        <ul aria-label="Posts" {...stylex.props(styles.posts)}>
          {items.map((item) => {
            const { value, disabled, onChange } = visibility(item);
            const shown = value === "show";
            return (
              <li key={item.id} {...stylex.props(styles.post)}>
                <button
                  type="button"
                  title={item.title}
                  disabled={pending(item)}
                  onClick={() => edit(item.id)}
                  {...stylex.props(styles.postTitle)}
                >
                  {item.title}
                </button>
                <time
                  dateTime={item.published_at}
                  {...stylex.props(styles.postDate)}
                >
                  {formatTime(item.published_at)}
                </time>
                <div {...stylex.props(styles.postControls)}>
                  <button
                    type="button"
                    aria-label={`Visibility of ${item.title}`}
                    aria-pressed={shown}
                    disabled={disabled}
                    onClick={() => onChange(shown ? "hide" : "show")}
                    {...stylex.props(styles.postVisibility)}
                  >
                    {shown ? (
                      <Eye size={16} aria-hidden />
                    ) : (
                      <EyeOff size={16} aria-hidden />
                    )}
                    {shown ? "Visible" : "Hidden"}
                  </button>
                  {actions(item)}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </ContentList>
  );
}
