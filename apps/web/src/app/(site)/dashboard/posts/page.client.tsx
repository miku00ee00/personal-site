"use client";

import * as stylex from "@stylexjs/stylex";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { ContentActions } from "#dashboard/components/content/list/content-actions.component";
import { useContentActions } from "#dashboard/components/content/list/content-actions.hook";
import { listStyles as styles } from "#dashboard/components/content/list/content-list.style";
import type { StatusChange } from "#modules/content/content.schema";
import { ROUTES } from "#modules/routes/routes.const";

import { deletePost, setPostStatus } from "./_actions/post.actions";

type Props = StatusChange & { title: string; children: ReactNode };

export const PostRow = ({ id, title, status, children }: Props) => {
  const { pending, deleting, visibility, onDelete } = useContentActions({
    id,
    status,
    subject: "post",
    remove: deletePost,
    setStatus: setPostStatus,
  });
  if (deleting) return null;
  const href = ROUTES.DASHBOARD.EDIT_POST(id);
  const shown = visibility.value === "show";
  return (
    <li {...stylex.props(styles.post)}>
      <Link
        href={href}
        prefetch={false}
        title={title}
        inert={pending}
        {...stylex.props(styles.postTitle)}
      >
        {title}
      </Link>
      {children}
      <div {...stylex.props(styles.postControls)}>
        <button
          type="button"
          aria-label={`Visibility of ${title}`}
          aria-pressed={shown}
          disabled={visibility.disabled}
          onClick={() => visibility.onChange(shown ? "hide" : "show")}
          {...stylex.props(styles.postVisibility)}
        >
          {shown ? (
            <Eye size={16} aria-hidden />
          ) : (
            <EyeOff size={16} aria-hidden />
          )}
          {shown ? "Visible" : "Hidden"}
        </button>
        <ContentActions href={href} pending={pending} onDelete={onDelete} />
      </div>
    </li>
  );
};
