"use client";

import { ContentActions } from "#dashboard/components/content/list/content-actions.component";
import { useContentActions } from "#dashboard/components/content/list/content-actions.hook";
import { VisibilityControl } from "#dashboard/components/content/visibility-control.component";
import type { StatusChange } from "#modules/content/content.schema";
import { ROUTES } from "#modules/routes/routes.const";

import { deleteThought, setThoughtStatus } from "./_actions/thought.actions";

export const ThoughtActions = ({
  id,
  status,
  heading,
}: StatusChange & { heading: string }) => {
  const { pending, deleting, visibility, onDelete } = useContentActions({
    id,
    status,
    subject: "thought",
    remove: deleteThought,
    setStatus: setThoughtStatus,
  });
  if (deleting) return <span data-deleting hidden />;
  return (
    <>
      <VisibilityControl
        {...visibility}
        label={`Visibility of ${heading || "thought"}`}
      />
      <ContentActions
        href={ROUTES.DASHBOARD.EDIT_THOUGHT(id)}
        pending={pending}
        onDelete={onDelete}
      />
    </>
  );
};
