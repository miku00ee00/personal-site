import { notFound } from "next/navigation";

import { ContentEditor } from "#dashboard/components/content/editor/content-editor.component";
import { queryContent } from "#dashboard/services/content.service";
import { thoughts } from "#db/db.table";
import { runApp } from "#modules/app.layer";
import { ROUTES } from "#modules/routes/routes.const";

import { saveThought } from "../../_actions/thought.actions";

export const metadata = { title: "Edit Thought" };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const initial = await queryContent(thoughts, id).pipe(runApp);
  if (!initial) notFound();
  return (
    <ContentEditor
      title={metadata.title}
      listHref={ROUTES.DASHBOARD.THOUGHTS}
      saveAction={saveThought}
      initial={initial}
    />
  );
}
