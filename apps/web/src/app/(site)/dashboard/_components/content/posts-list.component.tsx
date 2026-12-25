import * as stylex from "@stylexjs/stylex";
import { Eye, EyeOff } from "lucide-react";
import type { ReactNode } from "react";

import type { Status } from "#lib/shared/content/content.schema";
import type { PostSummary } from "#lib/shared/content/post.schema";
import { formatTime } from "#site/lib/time/date.helper";

import { listStyles as styles } from "./content-list.style";

export function PostsList({
  items,
  pending,
  visibility,
  actions,
  onEdit,
}: Readonly<{
  items: readonly PostSummary[];
  pending: (item: PostSummary) => boolean;
  visibility: (item: PostSummary) => {
    value: Status;
    disabled?: boolean;
    onChange: (status: Status) => void;
  };
  actions: (item: PostSummary) => ReactNode;
  onEdit: (id: string) => void;
}>) {
  return (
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
              onClick={() => onEdit(item.id)}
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
  );
}
